import { abertos, formatarTempo, marcos } from '../../lib/vertiMetricas'
import { Avatar, BOTAO_CLARO, BOTAO_ESCURO, COBERTURA, Cartao, LADO, Selo } from './ui'

function Ficha({ grupo }) {
  const linhas = [
    ['Quem deve responder', grupo.quem], ['Participantes', grupo.participantes],
    ['Leitura', COBERTURA[grupo.cobertura].rotulo], ['Prazo de resposta', 'Não definido. O tempo é corrido.'],
  ]
  return (
    <aside className="flex-[1_1_240px] bg-[#16181D] text-white rounded-3xl p-5 flex flex-col gap-4">
      <div>
        <div className="text-lg font-extrabold">{grupo.nome}</div>
        <div className="text-xs text-[#C9CBD1] mt-1">{grupo.resumo}</div>
      </div>
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo} className="border-t border-[#33363F] pt-3">
          <div className="text-[11px] font-bold text-brand">{rotulo}</div>
          <div className="text-[13px] mt-1">{valor}</div>
        </div>
      ))}
    </aside>
  )
}

export default function Conversas({ grupos, pedidos, grupoId, abrirConversa, podeEncerrar, encerrar }) {
  const grupo = grupos.find(g => g.id === grupoId) || grupos[0]
  if (!grupo) return null
  const doGrupo = pedidos.filter(p => p.grupo === grupo.id).sort((a, b) => b.min - a.min)

  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {grupos.map(g => {
          const n = abertos(pedidos).filter(p => p.grupo === g.id).length
          return (
            <button key={g.id} onClick={() => abrirConversa(g.id)} aria-pressed={g.id === grupo.id}
              className={`min-h-[42px] rounded-full px-4 text-xs font-bold ${g.id === grupo.id ? 'bg-[#16181D] text-white' : 'bg-white text-[#3b3e46]'}`}>
              {g.nome}{n ? ` · ${n}` : ''}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex-[3_1_440px] min-w-0 flex flex-col gap-3.5">
          {doGrupo.length === 0 && (
            <Cartao className="text-[13px]">
              {grupo.cobertura === 'indisponivel' ? 'Sem dados: a coleta está indisponível. Não dá para afirmar que não há pendência.' : 'Nenhum pedido de exemplo neste grupo.'}
            </Cartao>
          )}
          {doGrupo.map(p => (
            <Cartao key={p.id} className="flex flex-col gap-3.5">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <h2 className="text-base font-extrabold">{p.titulo}</h2>
                  <span className="text-xs text-[#5b5e66]">{p.assunto} · responsável {p.atribuicao}{p.responsavel ? `: ${p.responsavel}` : ''}</span>
                </div>
                <Selo tom={LADO[p.lado].tom}>{p.lado === 'resolvido' ? 'Resolvido' : `${LADO[p.lado].rotulo} há ${formatarTempo(p.min)}`}</Selo>
              </div>
              <div className="flex gap-1.5">
                {marcos(p).map(x => (
                  <div key={x.nome} className="flex-1 flex flex-col gap-1.5">
                    <span className={`h-1.5 rounded-full ${x.feito ? 'bg-brand' : 'bg-[#E9E7E0]'}`} />
                    <span className={`text-[11px] font-bold ${x.feito ? '' : 'text-[#6b6e76]'}`}>{x.nome}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2.5 bg-[#F4F3EF] rounded-2xl p-3.5">
                {p.mensagens.map((msg, i) => (
                  <div key={i} className={`flex items-end gap-2 ${msg.nosso ? 'flex-row-reverse' : ''}`}>
                    <Avatar nome={msg.autor} className="w-8 h-8" />
                    <div className={`max-w-[480px] rounded-2xl px-3.5 py-3 ${msg.nosso ? 'bg-[#FFE680] rounded-br-sm' : 'bg-white rounded-bl-sm'}`}>
                      <div className="text-[11px] font-bold">{msg.autor}</div>
                      <div className="text-sm mt-0.5">{msg.texto}</div>
                      {msg.quando.split(' · ').map((parte, k) => (
                        <div key={k} className={parte.startsWith('respondeu em')
                          ? 'inline-block mt-1.5 rounded-full bg-[#16181D] text-white px-2.5 py-0.5 text-[11px] font-bold'
                          : 'text-[11px] text-[#55575e] mt-1.5'}>{parte}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {podeEncerrar && p.lado !== 'resolvido' && <button className={`${BOTAO_ESCURO} self-start`} onClick={() => encerrar(p.id, true)}>Marcar como resolvido</button>}
              {p.encerradoPorPessoa && <button className={`${BOTAO_CLARO} self-start`} onClick={() => encerrar(p.id, false)}>Reabrir</button>}
            </Cartao>
          ))}
        </div>
        <Ficha grupo={grupo} />
      </div>
    </>
  )
}
