// Regras puras do Calendário (/verti/calendario) e das datas em "Relatórios por obra".
// Cada data diz de onde veio. O que falta ou diverge aparece assim, e nunca é escolhido em silêncio:
//   feito    → aconteceu, com registro da data
//   hoje     → marcado para hoje
//   previsto → ainda vem
//   passou   → a data passou e ninguém registrou que aconteceu
import { dataCurta, diasEntre, hojeEmSaoPaulo, lerPrazo, semAcento } from './vertiRelatorios.js'

export const TIPOS = [
  { id: 'instalacao', nome: 'Instalação' },
  { id: 'carga', nome: 'Material e navios' },
  { id: 'andamento', nome: 'Montagem e vistorias' },
  { id: 'documentos', nome: 'ART e alvarás' },
  { id: 'prazos', nome: 'Cobranças e prazos' },
]

const COBRANCAS = 'Cobranças do grupo'

const unir = (lista) => (lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`)

export function nomeDoEquipamento(e) {
  const serie = e.serie || e.id
  return e.apelido && e.apelido !== serie ? `${serie} (${e.apelido})` : serie
}

// Tabela "Compromissos" do diário que a Verti mantém de cada obra. É texto livre: só entra a linha
// com uma data exata; o resto continua no diário completo.
export function lerPrazosDoDiario(texto, referencia) {
  const secao = /^##\s*Compromissos\b.*$([\s\S]*?)(?=^##\s|(?![\s\S]))/m.exec(texto ?? '')?.[1] ?? ''
  const linhas = secao.split('\n').filter(l => l.trim().startsWith('|')).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.replace(/\*/g, '').trim()))
  const cabecalho = (linhas[0] ?? []).map(semAcento)
  const [quem, oQue, prazo, situacao] = [/^quem/, /^o que/, /^prazo/, /^situacao/].map(r => cabecalho.findIndex(c => r.test(c)))
  if ([quem, oQue, prazo].includes(-1)) return []
  return linhas.slice(1).flatMap(l => {
    const data = lerPrazo(l[prazo], referencia)
    if (!data || /cumprid|superad|conclu[ií]d|cancelad|resolvid|reprogramad/i.test(l[situacao] ?? '')) return []
    return [{ data, quem: l[quem], oQue: l[oQue] }]
  })
}

const primeirosNomes = (t) => semAcento(t).split(/[/,]| e /).map(n => n.trim().split(/[\s(|]+/)[0]).filter(n => n.length > 2)

function eventosDaObra(o, obra, hoje) {
  const eventos = []
  const conferir = []
  // Ano absurdo é erro de digitação no cadastro: sai do calendário e vai para a lista a conferir.
  const plausivel = (data, oQue) => {
    const ano = Number(data.slice(0, 4))
    if (ano >= 2020 && ano <= Number(hoje.slice(0, 4)) + 10) return true
    conferir.push(`${oQue} está com a data ${dataCurta(data)}/${data.slice(0, 4)}`)
    return false
  }
  const por = (tipo, data, titulo, { itens = [], fonte, feito = false, nota = null }) => {
    if (!data || !plausivel(data, [titulo, ...itens].join(', '))) return
    eventos.push({ tipo, data, titulo, itens, fonte, nota, situacao: feito && data <= hoje ? 'feito' : data === hoje ? 'hoje' : data > hoje ? 'previsto' : 'passou' })
  }
  const HUB = 'Cadastro do equipamento no HUB'
  const nomes = new Map((o.equipamentos ?? []).map(e => [e.id, nomeDoEquipamento(e)]))
  const doDossie = (id) => unir((o.equipamentos ?? []).filter(e => e.dossie === id).map(nomeDoEquipamento).slice(0, 3)) || 'Obra'

  for (const e of o.equipamentos ?? []) {
    const itens = [nomeDoEquipamento(e)]
    // Com a data real, a prevista deixa de ser um compromisso e vira só uma nota.
    for (const [real, prevista, feito, falta, tipo] of [
      [e.inicio_real, e.inicio_previsto, 'Instalação começou', 'Início da instalação', 'instalacao'],
      [e.termino_real, e.termino_previsto, 'Instalação terminou', 'Término da instalação', 'instalacao'],
      [e.material_real, e.material_previsto, 'Material na obra', 'Chegada do material na obra', 'carga'],
    ]) {
      if (real) por(tipo, real, feito, { itens, fonte: HUB, feito: true, nota: prevista && prevista !== real ? `previsto para ${dataCurta(prevista)}` : null })
      else por(tipo, prevista, falta, { itens, fonte: HUB })
    }
    for (const [doc, inicio, fim] of [
      ['ART', e.art_inicio, e.art_fim],
      ['alvará de instalação', e.alvara_instalacao_inicio, e.alvara_instalacao_fim],
      ['alvará de funcionamento', e.alvara_funcionamento_inicio, e.alvara_funcionamento_fim],
    ]) {
      const artigo = doc === 'ART' ? 'da' : 'do'
      por('documentos', inicio, `Início ${artigo} ${doc}`, { itens, fonte: HUB, feito: true })
      // Documento que dura um dia quase sempre é a data de emissão digitada no lugar do vencimento.
      const curto = inicio && fim && diasEntre(inicio, fim) >= 0 && diasEntre(inicio, fim) <= 1
      por('documentos', fim, `Fim ${artigo} ${doc}`, { itens, fonte: HUB, feito: Boolean(e.termino_real), nota: curto ? `no HUB ${doc === 'ART' ? 'ela' : 'ele'} dura só um dia: confira a data` : null })
    }
    for (const t of e.etapas ?? []) por('andamento', t.em, 'Etapas da montagem', { itens: [`${itens[0]}: ${t.nome}`], fonte: 'Checklist do montador no HUB', feito: true })
  }

  for (const d of o.dossies ?? []) {
    por('carga', d.entregue, 'Equipamento entregue', { itens: [doDossie(d.id)], fonte: 'Dossiê da obra no HUB', feito: true })
    por('instalacao', d.pausada_ate, 'Fim da pausa da obra', { itens: [doDossie(d.id), d.pausa_motivo].filter(Boolean), fonte: 'Dossiê da obra no HUB' })
  }

  for (const a of o.andamento ?? []) {
    const quem = doDossie(a.dossie)
    // Envio sem nota no dia em que uma etapa foi concluída não acrescenta nada.
    if (!a.notas?.length && (o.equipamentos ?? []).some(e => e.dossie === a.dossie && e.etapas?.some(t => t.em === a.em))) continue
    por('andamento', a.em, a.pelo_escritorio ? 'Diário lançado pelo escritório' : 'Diário do montador', {
      itens: a.notas?.length ? a.notas.map(n => `${quem}: ${n.replace(/\s*\n\s*/g, ' ')}`) : [quem], fonte: 'Diário de obra no HUB', feito: true,
    })
  }

  for (const v of o.vistorias ?? []) {
    const base = { itens: [nomes.get(v.equipamento) ?? doDossie(v.dossie)], fonte: 'Vistorias no HUB' }
    if (v.fim) por('andamento', v.fim, 'Vistoria concluída', { ...base, feito: true })
    else if (v.inicio) por('andamento', v.inicio, 'Vistoria começou', { ...base, nota: 'sem conclusão registrada' })
    else por('andamento', v.agendada, 'Vistoria marcada', base)
  }

  for (const m of o.embarques ?? []) {
    const itens = [m.nome]
    const { importacao: imp, rastreio: ras } = m
    const lido = (f) => (f.atualizado ? `, atualizado em ${dataCurta(hojeEmSaoPaulo(new Date(f.atualizado)))}` : '')
    const RASTREIO = `Rastreio do navio${lido(ras)}`
    por('carga', m.saida, 'Saída do navio', { itens, fonte: RASTREIO, feito: true, nota: ras.navio })
    por('carga', m.entrega, 'Carga entregue', { itens, fonte: 'Importação do HUB', feito: true })
    if (m.chegou) por('carga', m.chegou, 'Chegada do navio confirmada', { itens, fonte: 'Embarques do HUB', feito: true, nota: ras.navio })
    else if (!m.entrega) {
      const outra = (f, fonte) => (f.chegada ? `diverge: ${fonte} mostra ${dataCurta(f.chegada)}${f.navio ? `, navio ${f.navio}` : ''}` : null)
      const iguais = imp.chegada && imp.chegada === ras.chegada
      if (iguais) por('carga', ras.chegada, 'Chegada do navio', { itens, fonte: 'Importação e rastreio', nota: ras.navio })
      else {
        por('carga', imp.chegada, 'Chegada do navio, pela Importação', { itens, fonte: `Importação do HUB${lido(imp)}`, nota: outra(ras, 'o rastreio') ?? imp.navio })
        por('carga', ras.chegada, 'Chegada do navio, pelo rastreio', { itens, fonte: RASTREIO, nota: outra(imp, 'a Importação') ?? ras.navio })
      }
    }
  }

  const cobrancas = obra.compromissos.filter(c => c.data)
  for (const c of cobrancas) por('prazos', c.data, COBRANCAS, { itens: [`${c.responsavel || 'Sem responsável'}: ${c.oQue}`], fonte: 'Cobranças do grupo da obra' })

  // O diário repete parte das cobranças: mesma data e mesma pessoa contam uma vez só.
  const atualizado = o.diario?.atualizado ? hojeEmSaoPaulo(new Date(o.diario.atualizado)) : hoje
  for (const p of lerPrazosDoDiario(o.diario?.texto, atualizado)) {
    const nomesDoPrazo = primeirosNomes(p.quem)
    if (cobrancas.some(c => c.data === p.data && primeirosNomes(c.responsavel ?? '').some(n => nomesDoPrazo.includes(n)))) continue
    por('prazos', p.data, 'Prazos do diário da obra', { itens: [`${p.quem}: ${p.oQue}`], fonte: `Diário da obra, atualizado em ${dataCurta(atualizado)}` })
  }
  return { eventos, conferir }
}

// O que NÃO tem data. Sem isto, o calendário vazio pareceria uma obra tranquila.
function semData(o, obra) {
  const avisos = []
  const equipamentos = (o.equipamentos ?? []).filter(e => !e.termino_real)
  const nenhum = equipamentos.filter(e => !e.inicio_real && !e.inicio_previsto && !e.termino_previsto)
  const soTermino = equipamentos.filter(e => (e.inicio_real || e.inicio_previsto) && !e.termino_previsto)
  const quais = (lista) => (lista.length > 3 ? `${lista.length} equipamentos` : unir(lista.map(nomeDoEquipamento)))
  if (!o.equipamentos?.length) avisos.push('Sem equipamento cadastrado no HUB')
  if (nenhum.length) avisos.push(`Sem início e sem término previstos: ${quais(nenhum)}`)
  if (soTermino.length) avisos.push(`Sem término previsto: ${quais(soTermino)}`)
  for (const m of o.embarques ?? []) if (!m.chegou && !m.entrega && !m.importacao.chegada && !m.rastreio.chegada) avisos.push(`Navio sem previsão de chegada: ${m.nome}`)
  const cobrancas = obra.compromissos.filter(c => !c.data)
  if (cobrancas.length) avisos.push(cobrancas.length === 1 ? '1 cobrança sem data exata' : `${cobrancas.length} cobranças sem data exata`)
  return avisos
}

const PESO = { passou: 0, hoje: 1, previsto: 2, feito: 3 }
const ordemDoTipo = (tipo) => TIPOS.findIndex(t => t.id === tipo)
const naOrdem = (a, b) => a.data.localeCompare(b.data) || PESO[a.situacao] - PESO[b.situacao] || ordemDoTipo(a.tipo) - ordemDoTipo(b.tipo) || a.obra.localeCompare(b.obra, 'pt-BR')

// Dois elevadores com o mesmo término viram um evento só, com os dois dentro.
function juntar(eventos) {
  const grupos = new Map()
  for (const e of eventos) {
    const chave = [e.obraId, e.data, e.titulo, e.fonte, e.situacao, e.nota].join('|')
    const igual = grupos.get(chave)
    if (!igual) grupos.set(chave, { ...e, id: chave, itens: [...e.itens] })
    else igual.itens.push(...e.itens.filter(i => !igual.itens.includes(i)))
  }
  return [...grupos.values()].sort(naOrdem)
}

export function montarCalendario(datas, painel, agora = new Date()) {
  const hoje = hojeEmSaoPaulo(agora)
  const porId = new Map(painel.obras.map(o => [o.id, o]))
  const eventos = []
  const avisos = []
  const registros = []
  for (const o of datas?.obras ?? []) {
    const obra = porId.get(o.id)
    if (!obra) continue
    const lido = eventosDaObra(o, obra, hoje)
    const daObra = { obraId: o.id, obra: obra.nome }
    eventos.push(...lido.eventos.map(e => ({ ...e, ...daObra })))
    const falta = semData(o, obra)
    if (falta.length || lido.conferir.length) avisos.push({ ...daObra, falta, conferir: lido.conferir })
    for (const data of o.relatorios ?? []) registros.push({ ...daObra, data, relatorio: true })
    for (const c of o.conversas ?? []) registros.push({ ...daObra, data: c.em, mensagens: c.n })
  }
  return {
    hoje, eventos: juntar(eventos), registros,
    avisos: avisos.sort((a, b) => a.obra.localeCompare(b.obra, 'pt-BR')),
    feriados: new Map((datas?.feriados ?? []).map(f => [f.em, f.nome])),
  }
}

// Nome que cabe no quadradinho do dia
export function nomeCurto({ titulo }) {
  if (/^Vistoria/.test(titulo)) return 'Vistoria'
  if (/ART|alvará/.test(titulo)) return titulo.replace(/ d[ao] .*(ART|alvará).*/, ' $1')
  if (/navio/.test(titulo)) return /^Saída/.test(titulo) ? 'Navio saiu' : 'Navio chega'
  return {
    'Início da instalação': 'Início', 'Instalação começou': 'Início', 'Término da instalação': 'Término', 'Instalação terminou': 'Término',
    'Material na obra': 'Material', 'Chegada do material na obra': 'Material', 'Equipamento entregue': 'Entrega', 'Carga entregue': 'Entrega',
    'Fim da pausa da obra': 'Fim da pausa', 'Etapas da montagem': 'Montagem', [COBRANCAS]: 'Cobrança', 'Prazos do diário da obra': 'Prazo',
  }[titulo] ?? 'Diário'
}

export function filtrarEventos(eventos, { obra = '', tipo = '' } = {}) {
  return eventos.filter(e => (!obra || e.obraId === obra) && (!tipo || e.tipo === tipo))
}

// Passado, presente e futuro. As cobranças vencidas do grupo ficam de fora do passado: já estão em
// "Aguardando resposta". O prazo que só existe no diário não está lá, então continua aqui.
export function separarNoTempo(eventos) {
  const temTela = (e) => e.titulo === COBRANCAS
  const passou = eventos.filter(e => e.situacao === 'passou')
  return {
    passou: passou.filter(e => !temTela(e)).reverse(),
    hoje: eventos.filter(e => e.situacao === 'hoje'),
    previsto: eventos.filter(e => e.situacao === 'previsto'),
    vencidas: passou.filter(temTela).reduce((t, e) => t + e.itens.length, 0),
  }
}

export const nosProximos = (eventos, hoje, dias) => eventos.filter(e => e.situacao === 'previsto' && diasEntre(hoje, e.data) <= dias).length

// ---- Grade do mês ('2026-12'), de domingo a sábado
export function somarMes(mes, n) {
  const [ano, m] = mes.split('-').map(Number)
  return new Date(Date.UTC(ano, m - 1 + n, 1)).toISOString().slice(0, 7)
}

export function diasDoMes(mes) {
  const primeiro = new Date(`${mes}-01T00:00:00Z`)
  const inicio = new Date(primeiro.getTime() - primeiro.getUTCDay() * 86400000)
  const dias = []
  for (let i = 0; i < 42; i++) {
    const iso = new Date(inicio.getTime() + i * 86400000).toISOString().slice(0, 10)
    if (i >= 35 && i % 7 === 0 && !iso.startsWith(mes)) break
    dias.push({ iso, doMes: iso.startsWith(mes) })
  }
  return dias
}

export const nomeDoMes = (mes) => {
  const nome = new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' })
  return nome[0].toUpperCase() + nome.slice(1)
}

export const dataPorExtenso = (iso) => {
  const nome = new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return nome[0].toUpperCase() + nome.slice(1)
}
