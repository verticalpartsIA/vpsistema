import { supabase } from './supabase'

// Função publicada no projeto do VP HUB (supabase/functions-hub/verti-relatorios).
const URL_RELATORIOS = 'https://jxtqwzmpgofwctqajewt.supabase.co/functions/v1/verti-relatorios'

const MENSAGENS = {
  401: 'Sua sessão expirou. Entre de novo no portal.',
  403: 'Seu acesso não permite ver as conversas e os relatórios das obras.',
  404: 'Este grupo não está mais na lista do Painel Verti.',
}

// Nada é guardado no navegador: relatórios e conversas têm nomes e assuntos de clientes.
async function buscar(consulta, signal) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error(MENSAGENS[401])
  let resposta
  try {
    resposta = await fetch(URL_RELATORIOS + consulta, {
      headers: { Authorization: `Bearer ${session.access_token}` }, cache: 'no-store', signal,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new Error('Não consegui falar com o HUB. Confira a internet e tente de novo.')
  }
  if (!resposta.ok) throw new Error(MENSAGENS[resposta.status] || 'O HUB não entregou os dados agora. Tente de novo em alguns minutos.')
  return resposta.json()
}

export const buscarRelatorios = (signal) => buscar('', signal)
export const buscarCalendario = (signal) => buscar('?calendario=1', signal)
export const buscarObra = (id, signal) => buscar(`?obra=${encodeURIComponent(id)}`, signal)
export const buscarConversa = (id, signal) => buscar(`?conversa=${encodeURIComponent(id)}`, signal)
