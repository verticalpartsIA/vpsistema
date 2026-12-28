// As datas de cada obra, para o Calendário e para a ficha de "Relatórios por obra".
// Uma linha por grupo de obra ativo. `id` escolhe um grupo só; null traz todos.
//
// De que obra é cada coisa: o elevador vem do código da obra no cadastro do grupo e do contexto que a
// Verti monta todo dia (contexto_dia); o embarque vem SÓ do contexto. Nada é ligado por semelhança de nome.
// Valor em dinheiro, documento pessoal e local do check-in não são lidos.

// deno-lint-ignore no-explicit-any
export const consultaDatas = (sql: any, id: string | null) => sql`
  -- O contexto do dia é grande: lido uma vez por grupo, só as partes que ligam a obra ao HUB.
  with grupo as materialized (
    select g.jid, left(md5(g.jid), 12) as id, substring(g.obra from 'VPNI-(?:OB)?[0-9]+') as codigo,
      jsonb_path_query_array(x.contexto, '$.elevadores[*].id') as dossies,
      jsonb_path_query_array(x.contexto, '$.elevadores[*].equipamentos[*]') as equipamentos,
      jsonb_path_query_array(x.contexto, '$.embarques[*].nome_embarque') as embarques
    from verti_historico.grupos g
    left join verti_historico.contexto_dia x on x.grupo_jid = g.jid
      and x.data_ref = (select max(c.data_ref) from verti_historico.contexto_dia c where c.grupo_jid = g.jid)
    where g.ativo and g.tipo = 'interno' and (${id}::text is null or left(md5(g.jid), 12) = ${id}::text)),
  dossie as materialized (
    select g.jid, d.id, d.status_master, d.city, d.pausada_ate, d.pausa_motivo, d.equipamento_entregue_em, d.equip_type
    from grupo g join public.dossier_obra d on d.codigo_obra = g.codigo
      or g.dossies @> to_jsonb(d.id)),
  apelido as (
    select g.jid, q ->> 'equip_id' as equip_id, max(q ->> 'apelido_confirmado') as nome
    from grupo g, jsonb_array_elements(g.equipamentos) q group by 1, 2),
  equipamento as (
    select d.jid, jsonb_agg(jsonb_build_object(
      'id', e.id, 'dossie', d.id, 'serie', trim(e.numero_serie), 'apelido', trim(a.nome), 'tipo', e.tipo, 'descricao', trim(e.descricao),
      'etapa', d.status_master, 'inicio_previsto', e.previsao_inicio, 'termino_previsto', e.previsao_termino,
      'inicio_real', e.data_real_inicio, 'termino_real', e.data_real_termino,
      'material_previsto', e.previsao_chegada_material, 'material_real', e.chegada_real_material,
      'art_inicio', e.art_data_inicio, 'art_fim', e.art_data_termino,
      'alvara_instalacao_inicio', e.alvara_instalacao_inicio, 'alvara_instalacao_fim', e.alvara_instalacao_termino,
      'alvara_funcionamento_inicio', e.alvara_funcionamento_inicio, 'alvara_funcionamento_fim', e.alvara_funcionamento_termino,
      'avanco', k.avanco, 'etapas', k.etapas, 'etapas_sem_data', k.sem_data) order by e.numero_serie) as lista
    from dossie d
    join public.equipamentos_obra e on e.dossier_id = d.id
    left join apelido a on a.jid = d.jid and a.equip_id = e.id
    -- Checklist do montador: o próprio do equipamento, quando existe; se não, o padrão do tipo (soma 100).
    left join lateral (
      select round(100 * coalesce(sum(i.peso) filter (where s.flegado), 0) / nullif(sum(i.peso), 0), 1) as avanco,
        jsonb_agg(jsonb_build_object('em', s.concluido_em, 'nome', i.texto) order by s.concluido_em, i.ordem)
          filter (where s.flegado and s.concluido_em is not null) as etapas,
        count(*) filter (where s.flegado and s.concluido_em is null) as sem_data
      from public.acompanhamento_obra_itens i
      left join public.acompanhamento_obra_status s on s.item_id = i.id and s.dossier_id = d.id
      where s.aplica is distinct from false and (i.equipamento_id = e.id or (i.dossier_id is null and i.tipo_equipamento = e.tipo
        and not exists (select 1 from public.acompanhamento_obra_itens p where p.equipamento_id = e.id)))) k on true
    group by d.jid),
  andamento as (
    select d.jid, jsonb_agg(jsonb_build_object('em', l.data, 'dossie', d.id, 'notas', n.notas) order by l.data, l.enviado_em) as lista
    from dossie d join public.acompanhamento_obra_lancamentos l on l.dossier_id = d.id
    left join lateral (select jsonb_agg(t.nota) as notas from (
      select l.observacao as nota union all
      select i ->> 'observacao' from jsonb_array_elements(l.itens) i) t where trim(t.nota) <> '') n on true
    group by d.jid),
  -- O HUB grava a hora marcada da vistoria como se fosse UTC; o resto do banco usa a hora certa.
  vistoria as (
    select d.jid, jsonb_agg(jsonb_build_object('dossie', d.id, 'equipamento', v.equipamento_id, 'situacao', v.status,
      'agendada', (v.agendado_para at time zone 'UTC')::date, 'inicio', (v.checkin_em at time zone 'America/Sao_Paulo')::date,
      'fim', (v.concluido_em at time zone 'America/Sao_Paulo')::date) order by v.criado_em) as lista
    from dossie d join public.vistorias_atividades v on v.dossier_id = d.id group by d.jid),
  embarque as (
    select g.jid, jsonb_agg(jsonb_build_object('nome', trim(i.nome_embarque), 'etapa', i.status_etapa,
      'importacao', jsonb_build_object('chegada', i.eta_atual, 'navio', i.navio, 'atualizado', i.updated_at),
      'rastreio', jsonb_build_object('chegada', r.eta, 'navio', r.vessel, 'atualizado', r.tracking_updated_at),
      'saida', r.etd, 'chegou', (r.chegada_confirmada_em at time zone 'America/Sao_Paulo')::date, 'entrega', i.data_entrega) order by i.nome_embarque) as lista
    from grupo g join public.embarques_importacao i on g.embarques @> to_jsonb(i.nome_embarque)
    left join lateral (select m.* from public.embarques m where m.origem_embarque_importacao_id = i.id and not coalesce(m.teste, false)
      order by m.created_at desc limit 1) r on true
    group by g.jid)
  select jsonb_build_object('gerado_em', now(),
    'feriados', (select jsonb_agg(jsonb_build_object('em', f.data, 'nome', f.descricao) order by f.data)
      from public.calendario_feriados f where f.ativo and f.abrangencia = 'nacional'),
    'obras', coalesce(jsonb_agg(jsonb_build_object('id', g.id,
      'dossies', (select jsonb_agg(jsonb_build_object('id', d.id, 'etapa', d.status_master, 'cidade', trim(d.city), 'pausada_ate', d.pausada_ate,
        'pausa_motivo', d.pausa_motivo, 'entregue', (d.equipamento_entregue_em at time zone 'America/Sao_Paulo')::date) order by d.id) from dossie d where d.jid = g.jid),
      'equipamentos', e.lista, 'andamento', a.lista, 'vistorias', v.lista, 'embarques', m.lista,
      'diario', (select jsonb_build_object('texto', o.texto, 'atualizado', o.atualizado_em) from verti_historico.diario_obra o where o.grupo_jid = g.jid),
      'relatorios', (select jsonb_agg(distinct t.data_ref) from (
        select x.data_ref from verti_historico.relatorios x where x.grupo_jid = g.jid and x.tipo = 'relatorio' union all
        select x.data_ref from verti_historico.rascunhos x where x.grupo_jid = g.jid and x.texto_postado is not null) t),
      'conversas', (select jsonb_agg(jsonb_build_object('em', t.dia, 'n', t.n) order by t.dia) from (
        select (x.enviada_em at time zone 'America/Sao_Paulo')::date as dia, count(*) as n
        from verti_historico.mensagens x where x.grupo_jid = g.jid and not x.da_verti group by 1) t))), '[]'::jsonb)) as datas
  from grupo g
  left join equipamento e on e.jid = g.jid
  left join andamento a on a.jid = g.jid
  left join vistoria v on v.jid = g.jid
  left join embarque m on m.jid = g.jid`
