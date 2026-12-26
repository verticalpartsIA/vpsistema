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
