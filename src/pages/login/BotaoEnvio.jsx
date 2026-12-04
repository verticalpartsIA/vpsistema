import { CheckCircle } from 'lucide-react'

// estado: 'parado' | 'trabalhando' | 'confirmado'
export default function BotaoEnvio({ estado, rotulo, trabalhando, confirmado }) {
  return (
    <button type="submit" className="vpl-botao" disabled={estado !== 'parado'}>
      {estado === 'parado' && <><span>{rotulo}</span><span aria-hidden="true">→</span></>}
      {estado === 'trabalhando' && <><span className="vpl-girando" aria-hidden="true" /><span role="status">{trabalhando}</span></>}
      {estado === 'confirmado' && <><CheckCircle className="h-4 w-4" /><span role="status">{confirmado}</span></>}
    </button>
  )
}
