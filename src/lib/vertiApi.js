import { supabase } from './supabase'

// Função publicada no projeto do VP HUB (supabase/functions-hub/verti-relatorios).
const URL_RELATORIOS = 'https://jxtqwzmpgofwctqajewt.supabase.co/functions/v1/verti-relatorios'

const MENSAGENS = {
  401: 'Sua sessão expirou. Entre de novo no portal.',
  403: 'Seu acesso não permite ver os relatórios das obras.',
}

// Nada é guardado no navegador: os relatórios têm nomes e assuntos de clientes.
export async function buscarRelatorios(signal) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error(MENSAGENS[401])
  let resposta
  try {
    resposta = await fetch(URL_RELATORIOS, {
      headers: { Authorization: `Bearer ${session.access_token}` }, cache: 'no-store', signal,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new Error('Não consegui falar com o HUB. Confira a internet e tente de novo.')
  }
  if (!resposta.ok) throw new Error(MENSAGENS[resposta.status] || 'O HUB não entregou os relatórios agora. Tente de novo em alguns minutos.')
  return resposta.json()
}
