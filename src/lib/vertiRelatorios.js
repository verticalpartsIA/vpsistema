// Regras puras do resumo das obras (/verti/resumo): leem o relatório diário de cada grupo e
// devolvem o que a tela mostra. O relatório é texto de WhatsApp, escrito em dois formatos (o do
// Duet, com "🔴 *Problemas*" e lista; o da Verti, com um 🔴 por linha). O que não for reconhecido
// continua disponível no texto completo, nunca some.

const FUSO = 'America/Sao_Paulo'
const DIA_MS = 86400000

export const hojeEmSaoPaulo = (agora = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora)

const emMs = (iso) => Date.parse(`${iso}T00:00:00Z`)
export const diasEntre = (de, ate) => Math.round((emMs(ate) - emMs(de)) / DIA_MS)
export const dataCurta = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '—')

// "23/12" vem sem ano: vale o ano que deixa a data mais perto do relatório (04/01 num relatório de
// dezembro é do ano seguinte). "2ª quinzena/01", "sem data" e "—" não são data.
export function lerPrazo(prazo, referencia) {
  const m = /^\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s*$/.exec(prazo ?? '')
  if (!m) return null
  const montar = (ano) => {
    const iso = `${ano}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
    const ms = emMs(iso)
    return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== iso ? null : iso
  }
  if (m[3]) return montar(m[3])
  const ano = Number(referencia.slice(0, 4))
  return [ano - 1, ano, ano + 1].map(montar).filter(Boolean)
    .sort((a, b) => Math.abs(diasEntre(referencia, a)) - Math.abs(diasEntre(referencia, b)))[0] ?? null
}

export const semAcento = (t) => (t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const semMarcas = (t) => t.replace(/[*_]/g, '').trim()
const EMOJI_INICIAL = /^(?:\p{Extended_Pictographic}\uFE0F?\u200D?)+\s*/u

export function lerRelatorio(bruto) {
  const texto = (bruto ?? '').replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim()
  const lido = { texto, obra: null, semNovidades: null, problemas: [], perguntas: [] }
  let secao = null

  for (const linhaBruta of texto.split('\n')) {
    const linha = linhaBruta.trim()
    if (!linha || /^_.*_$/.test(linha)) continue
    const simples = semMarcas(linha)

    if (linha.startsWith('📋')) {
      lido.obra = /Obra\s+(.+?)\s+[–—-]\s/.exec(simples)?.[1] ?? null
      continue
    }
    if (/^sem novidades/i.test(simples)) { lido.semNovidades = simples; continue }

    const emoji = EMOJI_INICIAL.exec(linha)
    if (emoji) {
      const resto = linha.slice(emoji[0].length).trim()
      const titulo = semMarcas(resto)
      if (linha.startsWith('🔴')) {
        if (/^problemas?:?$/i.test(titulo)) secao = 'problemas'
        else { lido.problemas.push(resto); secao = 'continuacao' }
      } else if (linha.startsWith('📌')) {
        secao = 'problemas'
        if (!/^(travando|pend[êe]ncias?)\b[^:]*:?$/i.test(titulo)) lido.problemas.push(resto)
      } else if (linha.startsWith('❓')) {
        secao = 'perguntas'
        // "❓ *Perguntas*" e "❓ *HUB / Omie*" são títulos; "❓ @Fulano, a ART saiu?" já é a pergunta
        if (/[?@]/.test(titulo)) lido.perguntas.push(resto)
      } else secao = null
      continue
    }

    // Frase solta logo abaixo de um 🔴 ainda é dele; lista ou título em negrito já é outro assunto
    if (secao === 'continuacao') {
      if (/^[•\-–*]/.test(linha)) secao = null
      else lido.problemas[lido.problemas.length - 1] += ` ${linha}`
      continue
    }
    if (!secao) continue
    const item = linha.replace(/^[•\-–]\s+/, '').trim()
    const lista = lido[secao]
    // Linha sem marcador nem @ é continuação da anterior
    if (item === linha && !linha.startsWith('@') && lista.length) lista[lista.length - 1] += ` ${linha}`
    else lista.push(item)
  }
  return lido
}

// O mais recente ganha. No mesmo dia, o que foi postado no grupo vale mais que o rascunho.
export function escolherRelatorio({ rascunho, postado }) {
  const opcoes = []
  if (rascunho?.texto_postado) opcoes.push({ data: rascunho.data_ref, texto: rascunho.texto_postado, foiPostado: true, peso: 3 })
  if (postado?.texto) opcoes.push({ data: postado.data_ref, texto: postado.texto, foiPostado: true, peso: 2 })
  if (rascunho?.texto) opcoes.push({ data: rascunho.data_ref, texto: rascunho.texto, foiPostado: false, peso: 1 })
  return opcoes.sort((a, b) => b.data.localeCompare(a.data) || b.peso - a.peso)[0] ?? null
}

const ENCERRADO = /resolvid|conclu[ií]d|cancelad|encerrad/i

export function lerCompromissos(lista, referencia, hoje) {
  return (Array.isArray(lista) ? lista : [])
    .filter(c => c && !ENCERRADO.test(c.situacao ?? ''))
    .map(c => {
      const data = lerPrazo(c.prazo, referencia)
      const atraso = data ? diasEntre(data, hoje) : null
      const desde = lerPrazo(c.cobrado_desde, referencia)
      return {
        n: c.n, oQue: c.o_que ?? '', responsavel: c.responsavel || null, resposta: c.resposta || null,
        desde, espera: desde ? Math.max(0, diasEntre(desde, hoje)) : null, data, atraso,
        prazo: data ? dataCurta(data) : /\d/.test(c.prazo ?? '') ? c.prazo : null,
        quando: atraso === null ? 'sem_data' : atraso > 0 ? 'vencido' : atraso === 0 ? 'hoje' : 'a_vencer',
      }
    })
    .sort((a, b) => (b.atraso ?? -Infinity) - (a.atraso ?? -Infinity) || (a.n ?? 0) - (b.n ?? 0))
}

// Relatório sai de segunda a sexta, às 16h. Antes disso, o último dia útil ainda é o atual.
export function relatorioAtrasado(dataRelatorio, agora = new Date()) {
  const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, hour: '2-digit', hourCycle: 'h23' }).format(agora))
  let esperado = hojeEmSaoPaulo(agora)
  const recuar = () => { esperado = new Date(emMs(esperado) - DIA_MS).toISOString().slice(0, 10) }
  const fimDeSemana = () => [0, 6].includes(new Date(emMs(esperado)).getUTCDay())
  if (hora < 17) recuar()
  while (fimDeSemana()) recuar()
  return dataRelatorio < esperado
}

// Sem conversa da equipe há mais de uma semana. As mensagens da própria Verti não contam.
export const DIAS_PARADO = 7

const primeiroNome = (nome) => semAcento(nome).split(/[\s|]+/)[0]
const mesmaPessoa = (a, b) => primeiroNome(a) === primeiroNome(b)

const nomeDoGrupo = (nome) => (nome ?? '').replace(/^\s*\(?interno\)?\s*/i, '').replace(/^\((.*)\)$/, '$1').trim()

export function montarObra(grupo, agora = new Date()) {
  const hoje = hojeEmSaoPaulo(agora)
  const relatorio = escolherRelatorio(grupo)
  const doDia = relatorio && grupo.rascunho?.data_ref === relatorio.data ? grupo.rascunho : null
  const lido = lerRelatorio(relatorio?.texto)
  const compromissos = lerCompromissos(doDia?.compromissos?.length ? doDia.compromissos : grupo.agenda, relatorio?.data ?? hoje, hoje)
  const ac = grupo.acompanhamento
  const ultimaConversa = grupo.ultima_conversa ? hojeEmSaoPaulo(new Date(grupo.ultima_conversa)) : null
  const semConversa = ultimaConversa ? diasEntre(ultimaConversa, hoje) : null
  const pessoas = grupo.pessoas ?? []
  return {
    id: grupo.id, nome: lido.obra || nomeDoGrupo(grupo.nome), grupo: nomeDoGrupo(grupo.nome),
    codigo: grupo.obra || null, cliente: grupo.cliente || null, mensagens: grupo.mensagens ?? 0,
    ultimaConversa, semConversa, parado: semConversa === null || semConversa > DIAS_PARADO,
    pessoas, autores: grupo.autores ?? [],
    gestores: (grupo.gestores ?? []).map(nome => ({ nome, noGrupo: !pessoas.length || pessoas.some(p => mesmaPessoa(p, nome)) })),
    relatorio: relatorio && {
      data: relatorio.data, foiPostado: relatorio.foiPostado, atrasado: relatorioAtrasado(relatorio.data, agora), texto: lido.texto,
    },
    novidade: Boolean(relatorio) && !lido.semNovidades,
    problemas: lido.problemas, perguntas: lido.perguntas, compromissos,
    vencidos: compromissos.filter(c => c.quando === 'vencido'),
    hoje: compromissos.filter(c => c.quando === 'hoje'),
    depois: compromissos.filter(c => c.quando === 'a_vencer' || c.quando === 'sem_data'),
    notas: [doDia?.nota_conferencia, doDia?.observacoes].filter(Boolean),
    acompanhamento: ac ? { data: ac.data_ref, foiPostado: Boolean(ac.texto_postado), texto: ac.texto_postado || ac.texto } : null,
  }
}

// Novidade primeiro, depois quem tem mais prazo vencido. Sem relatório fica no fim.
export function montarPainel(resposta, agora = new Date()) {
  const obras = (resposta?.grupos ?? []).map(g => montarObra(g, agora)).sort((a, b) =>
    Boolean(b.relatorio) - Boolean(a.relatorio) || b.novidade - a.novidade ||
    b.vencidos.length - a.vencidos.length || a.nome.localeCompare(b.nome, 'pt-BR'))
  const soma = (campo) => obras.reduce((t, o) => t + o[campo].length, 0)
  return {
    obras, geradoEm: resposta?.gerado_em ?? null,
    totais: {
      obras: obras.length, comRelatorio: obras.filter(o => o.relatorio).length, novidade: obras.filter(o => o.novidade).length,
      problemas: soma('problemas'), vencidos: soma('vencidos'), hoje: soma('hoje'), perguntas: soma('perguntas'),
    },
  }
}

export const FILTROS = [
  { id: 'todas', nome: 'Todas', passa: () => true },
  { id: 'novidade', nome: 'Com novidade', passa: o => o.novidade },
  { id: 'vencidos', nome: 'Prazo vencido', passa: o => o.vencidos.length > 0 },
  { id: 'hoje', nome: 'Vence hoje', passa: o => o.hoje.length > 0 },
  { id: 'sem-relatorio', nome: 'Sem relatório', passa: o => !o.relatorio },
]

// Quebra o texto do WhatsApp em pedaços para a tela desenhar sem HTML vindo de fora.
// Só endereços do próprio HUB viram link.
export function pedacos(texto) {
  const partes = []
  const regra = /\*([^*\n]+)\*|(https:\/\/hub\.vpsistema\.com\/[^\s)]+)|(@[\p{L}]+)|(?<![\p{L}\p{N}_])_([^_\n]+)_(?![\p{L}\p{N}_])/gu
  let fim = 0
  for (const m of texto.matchAll(regra)) {
    if (m.index > fim) partes.push({ tipo: 'texto', texto: texto.slice(fim, m.index) })
    if (m[1]) partes.push({ tipo: 'negrito', texto: m[1] })
    else if (m[2]) partes.push({ tipo: 'link', texto: m[2] })
    else if (m[3]) partes.push({ tipo: 'pessoa', texto: m[3] })
    else partes.push({ tipo: 'italico', texto: m[4] })
    fim = m.index + m[0].length
  }
  if (fim < texto.length) partes.push({ tipo: 'texto', texto: texto.slice(fim) })
  return partes
}
