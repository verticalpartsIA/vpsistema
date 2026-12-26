import { BOTAO_CLARO, BOTAO_MARCA, Cartao, Selo } from './ui'

const VEREDITO = {
  corroborada: { rotulo: 'Corroborada', tom: 'verde', sinal: '=', fundo: 'bg-[#E4F4E8]' },
  contradita: { rotulo: 'Contradita', tom: 'vermelho', sinal: '≠', fundo: 'bg-[#FDE8E6]' },
  nao_verificavel: { rotulo: 'Não verificável', tom: 'neutro', sinal: '?', fundo: 'bg-[#EFEDE6]' },
}

export default function Verificacao({ grupos, pedidos, podeRevisar, revisoes, revisar }) {
  const itens = pedidos.filter(p => p.verificacao)
  return (
    <div className="flex flex-col gap-4 max-w-[960px]">
      {itens.length === 0 && <Cartao className="text-[13px]">Nada para verificar.</Cartao>}
      {itens.map(p => {
        const v = VEREDITO[p.verificacao.veredito]
        return (
          <Cartao key={p.id} className="flex flex-col gap-3.5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <span className="text-[13px] font-bold">{grupos.find(g => g.id === p.grupo).nome} · {p.titulo}</span>
              <Selo tom={v.tom}>{v.rotulo}</Selo>
            </div>
            <div className="flex flex-wrap gap-3 items-stretch">
              <div className="flex-[1_1_220px] bg-[#F4F3EF] rounded-2xl p-4">
                <div className="text-[11px] font-bold text-[#5b5e66]">Foi dito no grupo</div>
                <div className="text-2xl font-extrabold mt-2">{p.verificacao.dito}</div>
                <div className="text-xs text-[#5b5e66] mt-1.5">“{p.mensagens.at(-1).texto}”</div>
              </div>
              <div className="self-center text-3xl font-extrabold">{v.sinal}</div>
              <div className={`flex-[1_1_220px] rounded-2xl p-4 ${v.fundo}`}>
                <div className="text-[11px] font-bold">Consta na fonte</div>
                <div className="text-2xl font-extrabold mt-2">{p.verificacao.consta}</div>
                <div className="text-xs mt-1.5">{p.verificacao.fonte}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button className={BOTAO_MARCA} disabled={!podeRevisar} onClick={() => revisar(p.id, 'Confirmada por você')}>Confirmar</button>
              <button className={BOTAO_CLARO} disabled={!podeRevisar} onClick={() => revisar(p.id, 'Corrigida por você')}>Corrigir a avaliação</button>
              <span className="text-xs text-[#5b5e66]">{revisoes[p.id] || (podeRevisar ? 'Aguardando revisão' : 'Só o líder ou a diretoria revisam')}</span>
            </div>
          </Cartao>
        )
      })}
    </div>
  )
}
