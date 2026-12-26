import { useState } from 'react'
import { abertos, emColunas, formatarTempo } from '../../lib/vertiMetricas'
import { Avatar, Cartao, LADO, Selo } from './ui'

const MARCA = { nos: 'bg-brand', prometido: 'bg-[#16181D]', externo: 'bg-[#2456A6]', resolvido: 'bg-[#2E8B57]' }

function Lista({ grupos, pedidos, abrirConversa }) {
  const fila = abertos(pedidos)
  return (
    <Cartao className="!p-2.5 flex flex-col gap-1">
      {fila.length === 0 && <p className="p-3 text-xs text-[#5b5e66]">Ninguém esperando no que foi lido.</p>}
      {fila.map(p => (
        <button key={p.id} onClick={() => abrirConversa(p.grupo)} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-left rounded-2xl p-3 hover:shadow-md transition-shadow">
          <span className="flex-none w-24 text-lg font-extrabold">{formatarTempo(p.min)}</span>
          <span className="flex-[1_1_240px] flex flex-col">
            <span className="text-sm font-bold">{p.titulo}</span>
            <span className="text-[11px] text-[#5b5e66]">{grupos.find(g => g.id === p.grupo).nome} · {p.assunto} · {p.responsavel || 'responsável não identificado'}</span>
          </span>
          {p.prometido && <Selo tom="ambar">Prometido, sem retorno</Selo>}
          <Selo tom={LADO[p.lado].tom}>{LADO[p.lado].rotulo}</Selo>
        </button>
      ))}
    </Cartao>
  )
}

export default function Pendencias(props) {
  const [modo, setModo] = useState('lista')
  return (
    <>
      <div className="self-start flex gap-1 bg-white border border-[#E6E3DA] rounded-full p-1">
        {[['lista', 'Lista'], ['colunas', 'Colunas']].map(([id, nome]) => (
          <button key={id} onClick={() => setModo(id)} aria-pressed={modo === id}
            className={`min-h-[40px] rounded-full px-4 text-[13px] font-bold ${modo === id ? 'bg-[#16181D] text-white' : 'text-[#5b5e66]'}`}>{nome}</button>
        ))}
      </div>
      {modo === 'lista' ? <Lista {...props} /> : <Colunas {...props} />}
    </>
  )
}

function Colunas({ grupos, pedidos, abrirConversa }) {
  return (
    <div className="grid gap-3.5 items-start" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
      {emColunas(pedidos).map(c => (
        <section key={c.id} className="bg-[#EAE8E0] rounded-2xl p-2.5 flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-1.5 pt-1.5">
            <span className={`w-2.5 h-2.5 rounded-sm ${MARCA[c.id]}`} />
            <h2 className="flex-1 text-[13px] font-extrabold">{c.nome}</h2>
            <span className="text-[13px] font-extrabold">{c.itens.length}</span>
          </div>
          {c.itens.length === 0 && <p className="px-1.5 py-2 text-xs text-[#5b5e66]">Nada aqui.</p>}
          {c.itens.map(p => (
            <button key={p.id} onClick={() => abrirConversa(p.grupo)} className="text-left bg-white rounded-2xl p-3.5 flex flex-col gap-2.5 hover:shadow-lg transition-shadow">
              <span className="flex justify-between items-center gap-2">
                <Selo>{p.assunto}</Selo>
                <span className="text-xs font-extrabold">{p.lado === 'resolvido' ? '✓' : formatarTempo(p.min)}</span>
              </span>
              <span className="text-sm font-bold leading-snug">{p.titulo}</span>
              <span className="flex items-center gap-2">
                <Avatar nome={p.responsavel} />
                <span className="flex flex-col">
                  <span className="text-xs font-semibold">{p.responsavel || 'Não identificado'}</span>
                  <span className="text-[11px] text-[#5b5e66]">{grupos.find(g => g.id === p.grupo).nome} · {p.atribuicao}</span>
                </span>
              </span>
            </button>
          ))}
        </section>
      ))}
    </div>
  )
}
