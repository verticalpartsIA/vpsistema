import { HORAS, distribuicao, mapaDeChegada, periodos, porGrupo, resumoRespostas, serieDiaria, tempoOuTraco } from '../../lib/vertiMetricas'
import { Cartao } from './ui'

// Compara os últimos 14 dias com os 14 anteriores. Menos tempo é melhor.
function Comparacao({ agora, antes, tempo }) {
  if (agora === null || !antes) return <span className="text-[11px] text-[#5b5e66]">sem período anterior</span>
  const dif = Math.round(((agora - antes) / antes) * 100)
  const tom = !tempo || dif === 0 ? 'text-[#5b5e66]' : dif < 0 ? 'text-[#14532d]' : 'text-[#8a1c14]'
  return <span className={`text-[11px] font-bold ${tom}`}>{dif > 0 ? '▲' : dif < 0 ? '▼' : '='} {Math.abs(dif)}% sobre os 14 dias anteriores</span>
}

function Barras({ itens, rotuloAcessivel }) {
  const maior = Math.max(1, ...itens.map(i => i.valor || 0))
  return (
    <div className="flex items-end gap-1.5 h-36" role="img" aria-label={rotuloAcessivel}>
      {itens.map((i, k) => (
        <div key={k} title={i.dica} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1">
          {i.topo !== undefined && <span className="text-xs font-extrabold">{i.topo}</span>}
          <span className={`block w-full rounded-md ${i.valor ? 'bg-brand' : 'bg-[#EFEDE6]'}`} style={{ height: 4 + ((i.valor || 0) / maior) * 96 }} />
          <span className="text-[10px] font-semibold text-[#5b5e66] whitespace-nowrap">{i.nome}</span>
        </div>
      ))}
    </div>
  )
}

export default function Tempos({ grupos, pedidos, respostas, abrirConversa }) {
  const { atual, anterior } = periodos(respostas)
  const a = resumoRespostas(atual)
  const b = resumoRespostas(anterior)
  const kpis = [
    ['Tempo de resposta (mediana)', tempoOuTraco(a.mediana), a.mediana, b.mediana, true],
    ['9 em cada 10 respondidas em até', tempoOuTraco(a.p90), a.p90, b.p90, true],
    ['Respostas em 14 dias', a.n, a.n, b.n, false],
  ]
  const demorados = porGrupo(grupos, atual, pedidos).filter(g => g.n).sort((x, y) => y.mediana - x.mediana).slice(0, 5)
  const mapa = mapaDeChegada(atual)
  const maiorCelula = Math.max(1, ...mapa.flatMap(l => l.horas))

  return (
    <>
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
        {kpis.map(([nome, valor, agora, antes, tempo]) => (
          <Cartao key={nome} className="flex flex-col gap-1">
            <h2 className="text-xs font-bold text-[#5b5e66]">{nome}</h2>
            <div className="text-4xl font-extrabold tracking-tight">{valor}</div>
            <Comparacao agora={agora} antes={antes} tempo={tempo} />
          </Cartao>
        ))}
      </div>
      <p className="text-[11px] text-[#5b5e66] -mt-2">Tempo em horas corridas: não há horário comercial nem prazo definidos.</p>

      <div className="flex flex-wrap items-stretch gap-4">
        <Cartao className="flex-[3_1_460px] min-w-0 flex flex-col gap-4">
          <h2 className="text-sm font-extrabold">Mediana por dia, últimos 14 dias</h2>
          <Barras rotuloAcessivel="Mediana diária do tempo de resposta"
            itens={serieDiaria(respostas).map(d => ({
              nome: d.ha === 0 ? 'hoje' : `-${d.ha}`, valor: d.mediana,
              dica: d.mediana === null ? 'sem respostas' : `${tempoOuTraco(d.mediana)} em ${d.n} respostas`,
            }))} />
        </Cartao>
        <Cartao className="flex-[2_1_280px] flex flex-col gap-4">
          <h2 className="text-sm font-extrabold">Em quanto tempo se responde</h2>
          <Barras rotuloAcessivel="Distribuição do tempo de resposta"
            itens={distribuicao(atual).map(f => ({ nome: f.nome, valor: f.n, topo: f.n }))} />
        </Cartao>
      </div>

      <div className="flex flex-wrap items-stretch gap-4">
        <Cartao className="flex-[3_1_460px] min-w-0 flex flex-col gap-3">
          <h2 className="text-sm font-extrabold">Quando os pedidos chegam</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-separate" style={{ borderSpacing: 3 }}>
              <thead><tr><th />{HORAS.map(h => <th key={h} className="text-[10px] font-semibold text-[#5b5e66]">{h}h</th>)}</tr></thead>
              <tbody>
                {mapa.map(l => (
                  <tr key={l.nome}>
                    <th className="text-[10px] font-semibold text-[#5b5e66] text-left">{l.nome}</th>
                    {l.horas.map((n, i) => (
                      <td key={i} title={`${l.nome} ${HORAS[i]}h: ${n}`} className="h-5 rounded-md"
                        style={{ background: n ? `rgba(22,24,29,${0.15 + (n / maiorCelula) * 0.85})` : '#EFEDE6' }} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Cartao>
        <Cartao className="flex-[2_1_280px] flex flex-col gap-2">
          <h2 className="text-sm font-extrabold">Grupos que mais demoram</h2>
          {demorados.length === 0 && <p className="text-xs text-[#5b5e66]">Sem respostas no período.</p>}
          {demorados.map(g => (
            <button key={g.id} onClick={() => abrirConversa(g.id)} className="flex justify-between gap-3 text-left rounded-xl px-2 py-2 hover:bg-[#F4F3EF]">
              <span className="text-[13px] font-bold">{g.nome}</span>
              <span className="text-[13px] font-extrabold whitespace-nowrap">{tempoOuTraco(g.mediana)}</span>
            </button>
          ))}
        </Cartao>
      </div>
    </>
  )
}
