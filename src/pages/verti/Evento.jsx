import { dataCurta } from '../../lib/vertiRelatorios'
import { Selo, Texto } from './ui'

// A cor diz o tempo, igual no calendário e na ficha da obra.
export const TEMPO = {
  feito: { rotulo: 'aconteceu', tom: 'verde', ponto: 'bg-[#2E8B57]' },
  hoje: { rotulo: 'hoje', tom: 'amarelo', ponto: 'bg-brand' },
  previsto: { rotulo: 'previsto', tom: 'azul', ponto: 'bg-[#2456A6]' },
  passou: { rotulo: 'passou sem confirmação', tom: 'vermelho', ponto: 'bg-[#D93025]' },
}

export function Evento({ e, comData = true, comObra = true }) {
  return (
    <li className="flex flex-col gap-1.5 py-3 border-t border-[#EFEDE6] first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {comData && <span className="text-sm font-extrabold">{dataCurta(e.data)}/{e.data.slice(2, 4)}</span>}
        <span className="text-[13px] font-bold">{e.titulo}</span>
        <Selo tom={TEMPO[e.situacao].tom}>{e.tipo === 'prazos' && e.situacao === 'passou' ? 'prazo vencido' : TEMPO[e.situacao].rotulo}</Selo>
      </div>
      {comObra && <span className="text-xs font-bold text-[#163C78]">{e.obra}</span>}
      {/* Só números de série: cabem em uma linha */}
      {e.itens.every(i => i.length <= 30)
        ? <span className="text-[13px] leading-relaxed">{e.itens.join(', ')}</span>
        : <ul className="flex flex-col gap-0.5">{e.itens.map(i => <li key={i} className="text-[13px] leading-relaxed break-words"><Texto>{i}</Texto></li>)}</ul>}
      <span className="text-[11px] text-[#5b5e66]">
        {e.nota && <span className={e.nota.startsWith('diverge') ? 'font-bold text-[#8a1c14]' : ''}>{e.nota[0].toUpperCase() + e.nota.slice(1)}. </span>}
        Fonte: {e.fonte}
      </span>
    </li>
  )
}
