// A tela de login reage de forma diferente a código recusado, bloqueio por tentativas e falha do
// servidor (specs/002-novo-visual-login, FR14 a FR16). A decisão fica aqui, fora do React.

export const MENSAGEM_RECUSADO = 'Código inválido ou expirado. Confira e digite novamente, ou peça um novo.'
const MENSAGEM_FALHA = 'Não foi possível falar com o servidor. Tente novamente.'

// Normaliza o retorno de supabase.functions.invoke: quando há erro HTTP, o corpo vem em error.context.
export async function lerResposta({ data, error }) {
  if (!error) return { status: 200, corpo: data }
  let corpo = data
  if (!corpo) { try { corpo = await error.context.json() } catch { /* sem corpo */ } }
  return { status: error.context?.status, corpo }
}

export function classificarCodigo({ status, corpo }, aceito) {
  if (status === 200 && aceito(corpo)) return { tipo: 'ok', corpo }
  if (status === 429) return { tipo: 'bloqueado', mensagem: corpo?.error || 'Muitas tentativas. Peça um novo código.' }
  if (status === 400 || status === 401) return { tipo: 'recusado', mensagem: MENSAGEM_RECUSADO }
  return { tipo: 'falha', mensagem: corpo?.error || MENSAGEM_FALHA }
}

// Recuperação de senha: as duas confirmações (e-mail, WhatsApp) viram um resultado só.
export function combinarConfirmacoes(resultados) {
  const bloqueado = resultados.find((r) => r.tipo === 'bloqueado')
  if (bloqueado) return bloqueado
  const falha = resultados.find((r) => r.tipo === 'falha')
  if (falha) return falha
  const errados = resultados.flatMap((r, i) => (r.tipo === 'recusado' ? [i] : []))
  if (!errados.length) return { tipo: 'ok' }
  const qual = errados.length === resultados.length
    ? 'Os dois códigos estão inválidos ou expirados.'
    : `Código ${errados[0] === 0 ? 'do e-mail' : 'do WhatsApp'} inválido ou expirado.`
  return { tipo: 'recusado', errados, mensagem: `${qual} Confira e digite novamente, ou peça novos códigos.` }
}
