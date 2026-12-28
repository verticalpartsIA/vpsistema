import postgres from 'npm:postgres@3.4.4'

// Publicada no projeto do VP HUB (ver ../README.md). Entrega ao Painel Verti do portal o
// último relatório de cada grupo de obra. Só leitura.
// • Quem pode: o portal manda o login da pessoa, e esta função PERGUNTA ao vpsistema
//   (rpc verti_pode_ver). A regra fica no banco do vpsistema; aqui não há senha nova.
// • Leitura: conexão interna do HUB (SUPABASE_DB_URL), em transação somente leitura, porque
//   o esquema verti_historico é fechado de propósito para a API e para os usuários do HUB.

const VPSISTEMA_URL = 'https://ubdkoqxfwcraftesgmbw.supabase.co'
// Chave PÚBLICA (anon) do vpsistema, a mesma que está no site.
const VPSISTEMA_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InViZGtvcXhmd2NyYWZ0ZXNnbWJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwNjUwMjcsImV4cCI6MjA5MDY0MTAyN30.s1A15nFQVne94gbz0511L2IYvHdTcgYeL0H8YU80iI8'
const ORIGENS = ['https://vpsistema.com', 'https://www.vpsistema.com']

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

  const dbUrl = Deno.env.get('SUPABASE_DB_URL')
  if (!dbUrl) return json({ erro: 'indisponivel' }, 500)
  const sql = postgres(dbUrl, { prepare: false, max: 1 })
  try {
    const [linha] = await sql.begin('read only', (tx) => tx`
      select jsonb_build_object('gerado_em', now(), 'grupos', coalesce(jsonb_agg(jsonb_build_object(
        'nome', g.nome, 'obra', g.obra, 'ultima_conversa', m.ultima, 'ultima_copia', s.ultima_execucao,
        'rascunho', r.j, 'postado', p.j, 'acompanhamento', a.j, 'agenda', c.lista) order by g.nome), '[]'::jsonb)) as painel
      from verti_historico.grupos g
      left join verti_historico.sincronizacao s on s.grupo_jid = g.jid
      left join verti_historico.compromissos c on c.grupo_jid = g.jid
      left join lateral (
        select max(x.enviada_em) as ultima from verti_historico.mensagens x
        where x.grupo_jid = g.jid and not x.da_verti) m on true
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
    return json(linha.painel)
  } catch (e) {
    // O detalhe fica no log da função; a tela recebe só o código.
    console.error('verti-relatorios:', e)
    return json({ erro: 'indisponivel' }, 500)
  } finally {
    await sql.end({ timeout: 2 })
  }
})
