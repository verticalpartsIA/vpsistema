import { useEffect, useState } from 'react'
import { BOTAO_ESCURO, Cartao } from './ui'

// Busca que cada tela faz por conta própria. `chave` muda quando é preciso ler de novo (outra obra ou
// o botão Atualizar), e a resposta de uma chave antiga nunca aparece no lugar da nova.
export function useLeitura(buscar, chave) {
  const [estado, setEstado] = useState({ chave: null, dado: null, erro: null })
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    const controle = new AbortController()
    buscar(controle.signal)
      .then(dado => { if (!controle.signal.aborted) setEstado({ chave, dado, erro: null }) })
      .catch(e => { if (!controle.signal.aborted) setEstado({ chave, dado: null, erro: e.message }) })
    return () => controle.abort()
    // `buscar` é recriada a cada desenho da tela; quem manda na releitura é a chave.
  }, [chave, tentativa]) // eslint-disable-line react-hooks/exhaustive-deps
  const atual = estado.chave === chave ? estado : { dado: null, erro: null }
  return { ...atual, tentar: () => { setEstado({ chave: null, dado: null, erro: null }); setTentativa(t => t + 1) } }
}

export function Aguarde({ erro, tentar, children }) {
  return (
    <Cartao className="flex flex-col items-start gap-3">
      <p role="status" className="text-sm font-semibold">{erro || children}</p>
      {erro && <button className={BOTAO_ESCURO} onClick={tentar}>Tentar de novo</button>}
    </Cartao>
  )
}
