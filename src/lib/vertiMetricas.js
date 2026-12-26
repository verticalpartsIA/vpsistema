// Regras puras do Painel Verti (sem React e sem banco). Testes em __tests__/vertiMetricas.test.mjs.
// Não há prazo (SLA) definido: o tempo é corrido e nada é marcado como atrasado.

export function formatarTempo(min) {
  if (min >= 1440) return `${Math.floor(min / 1440)} d ${Math.floor((min % 1440) / 60)} h`
  if (min >= 60) return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`
  return `${min} min`
}

// Marcar/reabrir na tela: `encerrados` guarda os ids encerrados por uma pessoa.
export const aplicarEncerramentos = (pedidos, encerrados) =>
  pedidos.map(p => (encerrados[p.id] ? { ...p, lado: 'resolvido', encerradoPorPessoa: true } : p))

// Perfil de pré-visualização. Colaborador só enxerga Obras e os próprios pedidos;
// líder só a área dele. A proteção de verdade será no banco (RLS), não aqui.
export function visaoDoPerfil(grupos, pedidos, perfil, pessoa) {
  const visiveis = perfil === 'lider' ? grupos.filter(g => g.area === 'Obras')
    : perfil === 'colaborador' ? grupos.filter(g => g.tipo === 'obras')
    : grupos
  const ids = new Set(visiveis.map(g => g.id))
  const doEscopo = pedidos.filter(p => ids.has(p.grupo))
  return { grupos: visiveis, pedidos: perfil === 'colaborador' ? doEscopo.filter(p => p.responsavel === pessoa) : doEscopo }
}

export const abertos = (pedidos) => pedidos.filter(p => p.lado !== 'resolvido').sort((a, b) => b.min - a.min)

const FAIXAS = [['até 4 h', 0, 240], ['4 a 12 h', 240, 720], ['12 a 24 h', 720, 1440], ['+ de 1 dia', 1440, Infinity]]

export const faixasDeIdade = (pedidos) =>
  FAIXAS.map(([nome, de, ate]) => ({ nome, n: abertos(pedidos).filter(p => p.min >= de && p.min < ate).length }))

export function porAssunto(pedidos) {
  const conta = {}
  abertos(pedidos).forEach(p => { conta[p.assunto] = (conta[p.assunto] || 0) + 1 })
  return Object.entries(conta).map(([nome, n]) => ({ nome, n })).sort((a, b) => b.n - a.n)
}

// Falta de dado nunca vira zero: sem coleta, a situação é desconhecida.
export function situacaoDoGrupo(grupo, pedidos) {
  const doGrupo = abertos(pedidos).filter(p => p.grupo === grupo.id)
  if (grupo.cobertura === 'indisponivel' && !doGrupo.length) return { pedidos: [], rotulo: '—', ordem: -2 }
  if (doGrupo.length) return { pedidos: doGrupo, rotulo: formatarTempo(doGrupo[0].min), ordem: doGrupo[0].min }
  return { pedidos: [], rotulo: grupo.cobertura === 'completa' ? 'em dia' : 'nada visto', ordem: -1 }
}

export const gruposPorUrgencia = (grupos, pedidos) =>
  grupos.map(g => ({ ...g, situacao: situacaoDoGrupo(g, pedidos) })).sort((a, b) => b.situacao.ordem - a.situacao.ordem)

export const COLUNAS = [
  { id: 'nos', nome: 'Parado com a gente', filtro: p => p.lado === 'nos' && !p.prometido },
  { id: 'prometido', nome: 'Prometido, sem retorno', filtro: p => p.lado !== 'resolvido' && p.prometido },
  { id: 'externo', nome: 'Com o externo', filtro: p => p.lado === 'externo' && !p.prometido },
  { id: 'resolvido', nome: 'Resolvido', filtro: p => p.lado === 'resolvido' },
]

export const emColunas = (pedidos) =>
  COLUNAS.map(c => ({ id: c.id, nome: c.nome, itens: pedidos.filter(c.filtro).sort((a, b) => b.min - a.min) }))

// Trilha do pedido. "Vou verificar" reconhece, mas não responde nem encerra.
export function marcos(pedido) {
  const resolvido = pedido.lado === 'resolvido'
  return [
    { nome: 'Pedido', feito: true },
    { nome: 'Reconhecido', feito: resolvido || !!pedido.prometido },
    { nome: 'Respondido', feito: resolvido && !pedido.encerradoPorPessoa },
    { nome: 'Encerrado', feito: resolvido },
  ]
}

// ---- Tempo de resposta (horas corridas). Sem eventos o valor é null, nunca zero.
export function percentil(valores, p) {
  if (!valores.length) return null
  const v = [...valores].sort((a, b) => a - b)
  return v[Math.max(0, Math.ceil((p / 100) * v.length) - 1)]
}

export function mediana(valores) {
  if (!valores.length) return null
  const v = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(v.length / 2)
  return v.length % 2 ? v[meio] : Math.round((v[meio - 1] + v[meio]) / 2)
}

export function resumoRespostas(eventos) {
  const tempos = eventos.map(e => e.min)
  return { n: tempos.length, mediana: mediana(tempos), p90: percentil(tempos, 90) }
}

export const tempoOuTraco = (min) => (min === null ? '—' : formatarTempo(min))

export const periodos = (eventos, dias = 14) => ({
  atual: eventos.filter(e => e.ha < dias),
  anterior: eventos.filter(e => e.ha >= dias && e.ha < 2 * dias),
})

export const serieDiaria = (eventos, dias = 14) =>
  Array.from({ length: dias }, (_, i) => dias - 1 - i).map(ha => ({ ha, ...resumoRespostas(eventos.filter(e => e.ha === ha)) }))

const FAIXAS_RESPOSTA = [['até 15 min', 0, 15], ['15 a 30', 15, 30], ['30 a 60', 30, 60], ['1 a 4 h', 60, 240], ['+ de 4 h', 240, Infinity]]

export const distribuicao = (eventos) =>
  FAIXAS_RESPOSTA.map(([nome, de, ate]) => ({ nome, n: eventos.filter(e => e.min >= de && e.min < ate).length }))

export const HORAS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
export const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

// Quando os pedidos chegam: uma linha por dia da semana, uma coluna por hora.
export const mapaDeChegada = (eventos) =>
  DIAS.map((nome, dia) => ({ nome, horas: HORAS.map(hora => eventos.filter(e => e.dia === dia && e.hora === hora).length) }))

export const porGrupo = (grupos, eventos, pedidos) =>
  grupos.map(g => {
    const doGrupo = eventos.filter(e => e.grupo === g.id)
    return { ...g, ...resumoRespostas(doGrupo), abertas: abertos(pedidos).filter(p => p.grupo === g.id).length }
  })

// Ordem alfabética de propósito: a tela não é um ranking.
export function porPessoa(eventos, pedidos) {
  // Responsável de um pedido que está com o externo não é da equipe.
  const nossos = abertos(pedidos).filter(p => p.lado === 'nos')
  const nomes = new Set([...eventos.map(e => e.pessoa), ...nossos.map(p => p.responsavel).filter(Boolean)])
  return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(nome => {
    const meus = eventos.filter(e => e.pessoa === nome)
    return {
      nome, ...resumoRespostas(meus), grupos: new Set(meus.map(e => e.grupo)).size,
      abertas: nossos.filter(p => p.responsavel === nome).length,
    }
  })
}
