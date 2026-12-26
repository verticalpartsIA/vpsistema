import { abertos, faixasDeIdade, formatarTempo, gruposPorUrgencia, porAssunto } from '../../lib/vertiMetricas'
import Tempos from './Tempos'
import { BOTAO_ESCURO, COBERTURA, Cartao, Selo, Sigla } from './ui'

const TONS_IDADE = ['bg-[#FBE9A0]', 'bg-brand', 'bg-[#A88600]', 'bg-[#16181D]']

export default function VisaoGeral({ grupos, pedidos, respostas, abrirConversa }) {
  const lista = abertos(pedidos)
  const nossos = lista.filter(p => p.lado === 'nos')
  const topo = nossos[0] || lista[0]
  const grupoTopo = topo && grupos.find(g => g.id === topo.grupo)
  const idades = faixasDeIdade(pedidos)
  const maiorIdade = Math.max(1, ...idades.map(i => i.n))
  const assuntos = porAssunto(pedidos)
  const maiorAssunto = Math.max(1, ...assuntos.map(a => a.n))
  const parteNossa = lista.length ? (nossos.length / lista.length) * 100 : 0

  return (
    <>
      <div className="flex flex-wrap gap-4">
        <section className="flex-[3_1_460px] bg-brand rounded-3xl p-6 flex flex-wrap gap-6 items-center">
          <div className="bg-[#16181D] text-brand rounded-2xl min-w-[150px] px-4 py-4 text-center">
            <div className="text-7xl font-extrabold leading-none">{nossos.length}</div>
            <div className="text-[11px] font-semibold text-white">esperando por nós</div>
          </div>
          <div className="flex-[1_1_240px] flex flex-col items-start gap-2">
            {topo ? (
              <>
                <div className="text-xs font-bold">Parado há mais tempo com {topo.lado === 'nos' ? 'a gente' : 'o externo'}</div>
                <div className="text-4xl font-extrabold tracking-tight">{grupoTopo.nome}</div>
                <div className="text-base font-bold">Há {formatarTempo(topo.min)}: {topo.titulo}</div>
                <div className="text-[13px] font-medium">Responsável: {topo.responsavel || 'não identificado'}</div>
                <button className={BOTAO_ESCURO} onClick={() => abrirConversa(topo.grupo)}>Abrir a conversa →</button>
              </>
            ) : (
              <>
                <div className="text-3xl font-extrabold">Nada em aberto</div>
                <div className="text-[13px] font-medium">No que foi lido. Confira a cobertura de cada grupo.</div>
              </>
            )}
          </div>
        </section>

        <Cartao className="flex-[2_1_280px] flex flex-col gap-4">
          <h2 className="text-sm font-extrabold">Há quanto tempo está parado</h2>
          <div className="flex items-end gap-3 h-36">
            {idades.map((f, i) => (
              <div key={f.nome} className="flex-1 h-full flex flex-col justify-end items-center gap-1.5">
                <span className="text-base font-extrabold">{f.n}</span>
                <span className={`block w-full rounded-xl ${f.n ? TONS_IDADE[i] : 'bg-[#EFEDE6]'}`} style={{ height: 8 + (f.n / maiorIdade) * 80 }} />
                <span className="text-[10px] font-semibold text-[#5b5e66] whitespace-nowrap">{f.nome}</span>
              </div>
            ))}
          </div>
          <div className="flex h-3 rounded-full overflow-hidden bg-[#EFEDE6]">
            <span className="bg-brand" style={{ width: `${parteNossa}%` }} />
            <span className="bg-[#2456A6]" style={{ width: `${lista.length ? 100 - parteNossa : 0}%` }} />
          </div>
          <div className="flex justify-between text-[11px] font-bold">
            <span>Com a gente: {nossos.length}</span>
            <span className="text-[#2456A6]">Com o externo: {lista.length - nossos.length}</span>
          </div>
        </Cartao>
      </div>

      <Tempos grupos={grupos} pedidos={pedidos} respostas={respostas} abrirConversa={abrirConversa} />

      <div className="flex flex-wrap items-start gap-4">
        <Cartao className="flex-[3_1_460px] min-w-0 !p-2.5 flex flex-col gap-1">
          <h2 className="text-sm font-extrabold px-3 pt-3 pb-1.5">Grupos, do mais parado ao mais em dia</h2>
          {gruposPorUrgencia(grupos, pedidos).map(g => (
            <button key={g.id} onClick={() => abrirConversa(g.id)} className="flex items-center gap-3 w-full text-left rounded-2xl p-3 hover:shadow-md transition-shadow">
              <Sigla grupo={g} ativo={g.situacao.pedidos.length > 0} />
              <span className="flex-1 min-w-0 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="flex-[1_1_200px] flex flex-col">
                  <span className="text-sm font-bold">{g.nome}</span>
                  <span className="text-[11px] text-[#5b5e66]">{g.resumo}</span>
                </span>
                <span className="flex gap-1 min-w-[40px]">
                  {g.situacao.pedidos.map(p => <span key={p.id} className={`w-3.5 h-3.5 rounded ${p.lado === 'nos' ? 'bg-brand' : 'bg-[#2456A6]'}`} />)}
                </span>
                <Selo tom={COBERTURA[g.cobertura].tom}>{COBERTURA[g.cobertura].rotulo}</Selo>
              </span>
              <span className="flex-none min-w-[72px] text-right text-[15px] font-extrabold">{g.situacao.rotulo}</span>
            </button>
          ))}
        </Cartao>

        <Cartao className="flex-[2_1_280px] flex flex-col gap-3.5">
          <h2 className="text-sm font-extrabold">O que mais está sendo cobrado</h2>
          {assuntos.length === 0 && <p className="text-xs text-[#5b5e66]">Nada em aberto.</p>}
          {assuntos.map(a => (
            <div key={a.nome} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-semibold"><span>{a.nome}</span><span className="font-extrabold">{a.n}</span></div>
              <div className="h-2.5 rounded-full bg-[#EFEDE6]"><div className="h-2.5 rounded-full bg-[#16181D]" style={{ width: `${(a.n / maiorAssunto) * 100}%` }} /></div>
            </div>
          ))}
        </Cartao>
      </div>
    </>
  )
}
