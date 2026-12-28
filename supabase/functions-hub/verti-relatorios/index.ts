import postgres from 'npm:postgres@3.4.4'
import { consultaDatas } from './datas.ts'
import { limparDatas, limparGrupos, limparHistorico, limparMensagens } from './limpeza.ts'

// Publicada no projeto do VP HUB (ver ../README.md). Só leitura. Entrega ao Painel Verti do portal:
//   GET                  → todos os grupos de obra: último relatório, cobranças, pessoas e última conversa
//   GET ?conversa=<id>   → as mensagens de UM grupo, só quando a pessoa abre a conversa dele
//   GET ?obra=<id>       → os relatórios de todos os dias de UM grupo, com a ficha e as datas da obra
//   GET ?calendario=1    → as datas de todas as obras
// • Quem pode: o portal manda o login da pessoa, e esta função PERGUNTA ao vpsistema
//   (rpc verti_pode_ver). A regra fica no banco do vpsistema; aqui não há senha nova.
// • Leitura: conexão interna do HUB (SUPABASE_DB_URL), em transação somente leitura, porque
//   o esquema verti_historico é fechado de propósito para a API e para os usuários do HUB.

const VPSISTEMA_URL = 'https://ubdkoqxfwcraftesgmbw.supabase.co'
// Chave PÚBLICA (anon) do vpsistema, a mesma que está no site.
const VPSISTEMA_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InViZGtvcXhmd2NyYWZ0ZXNnbWJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwNjUwMjcsImV4cCI6MjA5MDY0MTAyN30.s1A15nFQVne94gbz0511L2IYvHdTcgYeL0H8YU80iI8'
const ORIGENS = ['https://vpsistema.com', 'https://www.vpsistema.com']

// Decisão de 28/12/2026: vale o histórico inteiro. 800 cobre todos os grupos de hoje com folga.
const LIMITE_MENSAGENS = 800
const LIMITE_RELATORIOS = 250 // um por dia útil: cerca de um ano

function cabecalhos(req: Request) {
  const origem = req.headers.get('origin') ?? ''
  return {
    'Access-Control-Allow-Origin': ORIGENS.includes(origem) ? origem : ORIGENS[0],
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json',
  }
}

async function conferir(autorizacao: string): Promise<'pode' | 'sem_permissao' | 'sem_login' | 'permissao_indisponivel'> {
  try {
    const r = await fetch(`${VPSISTEMA_URL}/rest/v1/rpc/verti_pode_ver`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: VPSISTEMA_ANON, Authorization: autorizacao },
      body: '{}',
      signal: AbortSignal.timeout(8000),
    })
    if (r.status === 401) return 'sem_login' // sessão vencida ou inválida
    if (r.status === 403) return 'sem_permissao'
    if (!r.ok) return 'permissao_indisponivel'
    return (await r.json()) === true ? 'pode' : 'sem_permissao'
  } catch {
    return 'permissao_indisponivel'
  }
}

Deno.serve(async (req) => {
  const headers = cabecalhos(req)
  const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers })

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (req.method !== 'GET') return json({ erro: 'metodo' }, 405)

  const autorizacao = req.headers.get('authorization') ?? ''
  if (!/^Bearer \S+$/.test(autorizacao)) return json({ erro: 'sem_login' }, 401)
  const situacao = await conferir(autorizacao)
  if (situacao !== 'pode') return json({ erro: situacao }, { sem_login: 401, sem_permissao: 403, permissao_indisponivel: 502 }[situacao])

  const pedido = new URL(req.url).searchParams
  const conversa = pedido.get('conversa')
  const obra = pedido.get('obra')
  if ([conversa, obra].some((id) => id !== null && !/^[0-9a-f]{12}$/.test(id))) return json({ erro: 'grupo' }, 400)

  const dbUrl = Deno.env.get('SUPABASE_DB_URL')
  if (!dbUrl) return json({ erro: 'indisponivel' }, 500)
  const sql = postgres(dbUrl, { prepare: false, max: 1 })
  // O id é um resumo do endereço do grupo no WhatsApp: serve de endereço na tela sem revelar nada.
  // Os nomes de contatos servem para trocar número de telefone por nome (ver limpeza.ts).
  const contatos = sql`(
    select coalesce(jsonb_object_agg(final, autor_nome), '{}'::jsonb) from (
      select distinct on (final) final, autor_nome from (
        select right(regexp_replace(autor_numero, '\\D', '', 'g'), 8) as final, autor_nome, enviada_em
        from verti_historico.mensagens
        where autor_numero ~ '\\d{8}' and autor_nome <> '' and autor_nome !~ '\\d{6}') n
      order by final, enviada_em desc) c)`
  try {
    if (conversa !== null) {
      const [linha] = await sql.begin('read only', (tx) => tx`
        select jsonb_build_object('gerado_em', now(), 'id', ${conversa}::text, 'contatos', ${contatos},
          'total', (select count(*) from verti_historico.mensagens x where x.grupo_jid = g.jid),
          'mensagens', (
            select jsonb_agg(jsonb_build_object('em', x.enviada_em, 'autor', x.autor_nome, 'verti', x.da_verti,
              'tipo', x.tipo, 'texto', x.texto, 'extra', x.conteudo_extra) order by x.enviada_em, x.id)
            from (select * from verti_historico.mensagens m where m.grupo_jid = g.jid
              order by m.enviada_em desc, m.id desc limit ${LIMITE_MENSAGENS}) x)) as conversa
        from verti_historico.grupos g
        where g.ativo and g.tipo = 'interno' and left(md5(g.jid), 12) = ${conversa}`)
      if (!linha) return json({ erro: 'grupo' }, 404)
      const { contatos: nomes, ...resto } = linha.conversa
      return json({ ...resto, mensagens: limparMensagens(resto.mensagens, nomes) })
    }

    if (obra !== null) {
      const linha = await sql.begin('read only', async (tx) => {
        const [historico] = await tx`
          select ${contatos} as contatos,
            (select jsonb_agg(x.j) from (
              select distinct on (r.data_ref) jsonb_build_object('data_ref', r.data_ref, 'texto', r.conteudo) as j
              from verti_historico.relatorios r where r.grupo_jid = g.jid and r.tipo = 'relatorio'
              order by r.data_ref desc, r.atualizado_em desc limit ${LIMITE_RELATORIOS}) x) as postados,
            (select jsonb_agg(x.j) from (
              select distinct on (r.data_ref, r.autor) jsonb_build_object('data_ref', r.data_ref, 'autor', r.autor, 'texto', r.texto,
                'texto_postado', r.texto_postado, 'observacoes', r.observacoes, 'nota_conferencia', r.nota_conferencia) as j
              from verti_historico.rascunhos r
              where r.grupo_jid = g.jid and r.autor in ('duet', 'duet-acompanhamento') and r.status <> 'descartado'
              order by r.data_ref desc, r.autor, r.id desc limit ${2 * LIMITE_RELATORIOS}) x) as rascunhos
          from verti_historico.grupos g
          where g.ativo and g.tipo = 'interno' and left(md5(g.jid), 12) = ${obra}`
        return historico && { ...historico, datas: (await tx`${consultaDatas(tx, obra)}`)[0].datas }
      })
      if (!linha) return json({ erro: 'grupo' }, 404)
      return json({ ...limparDatas(linha.datas, linha.contatos), ...limparHistorico(linha, linha.contatos) })
    }

    if (pedido.has('calendario')) {
      const [nomes, { datas }] = await sql.begin('read only', async (tx) => [
        (await tx`select ${contatos} as contatos`)[0].contatos, (await tx`${consultaDatas(tx, null)}`)[0],
      ])
      return json(limparDatas(datas, nomes))
    }

    const [linha] = await sql.begin('read only', (tx) => tx`
      select jsonb_build_object('gerado_em', now(), 'contatos', ${contatos}, 'grupos', coalesce(jsonb_agg(jsonb_build_object(
        'id', left(md5(g.jid), 12), 'nome', g.nome, 'obra', g.obra,
        'mensagens', m.total, 'autores', m.autores, 'ultima_conversa', m.ultima, 'ultima_copia', s.ultima_execucao,
        'cliente', x.cliente, 'pessoas', x.pessoas, 'gestores', x.gestores, 'pessoas_em', x.data_ref,
        'rascunho', r.j, 'postado', p.j, 'acompanhamento', a.j, 'agenda', c.lista) order by g.nome), '[]'::jsonb)) as painel
      from verti_historico.grupos g
      left join verti_historico.sincronizacao s on s.grupo_jid = g.jid
      left join verti_historico.compromissos c on c.grupo_jid = g.jid
      left join lateral (
        select count(*) as total, max(x.enviada_em) filter (where not x.da_verti) as ultima,
          coalesce(jsonb_agg(distinct x.autor_nome) filter (where not x.da_verti and x.autor_nome <> ''), '[]'::jsonb) as autores
        from verti_historico.mensagens x where x.grupo_jid = g.jid) m on true
      left join lateral (
        select x.data_ref, x.contexto #>> '{grupo,cliente}' as cliente, x.contexto -> 'gestores_obra' as gestores,
          jsonb_path_query_array(x.contexto, '$.pessoas_no_grupo[*].nome') as pessoas
        from verti_historico.contexto_dia x
        where x.grupo_jid = g.jid order by x.data_ref desc limit 1) x on true
      left join lateral (
        select jsonb_build_object('data_ref', x.data_ref, 'texto', x.texto, 'texto_postado', x.texto_postado,
          'compromissos', x.compromissos, 'observacoes', x.observacoes, 'nota_conferencia', x.nota_conferencia) as j
        from verti_historico.rascunhos x
        where x.grupo_jid = g.jid and x.autor = 'duet' and x.status <> 'descartado'
        order by x.data_ref desc, x.id desc limit 1) r on true
      left join lateral (
        select jsonb_build_object('data_ref', x.data_ref, 'texto', x.conteudo) as j
        from verti_historico.relatorios x
        where x.grupo_jid = g.jid and x.tipo = 'relatorio'
        order by x.data_ref desc, x.atualizado_em desc limit 1) p on true
      left join lateral (
        select jsonb_build_object('data_ref', x.data_ref, 'texto', x.texto, 'texto_postado', x.texto_postado) as j
        from verti_historico.rascunhos x
        where x.grupo_jid = g.jid and x.autor = 'duet-acompanhamento' and x.status <> 'descartado'
        order by x.data_ref desc, x.id desc limit 1) a on true
      where g.ativo and g.tipo = 'interno'`)
    const { contatos: nomes, ...painel } = linha.painel
    return json({ ...painel, grupos: limparGrupos(painel.grupos, nomes) })
  } catch (e) {
    // O detalhe fica no log da função; a tela recebe só o código.
    console.error('verti-relatorios:', e)
    return json({ erro: 'indisponivel' }, 500)
  } finally {
    await sql.end({ timeout: 2 })
  }
})
