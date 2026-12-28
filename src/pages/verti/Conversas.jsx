import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { buscarConversa } from '../../lib/vertiApi'
import { dataCurta } from '../../lib/vertiRelatorios'
import { montarDias, montarFila, rotuloDaMidia } from '../../lib/vertiConversas'
import { Avatar, BOTAO_ESCURO, Cartao, Selo, Texto, dias, seloDoPrazo } from './ui'

const LONGO = 600 // a partir daqui o texto vem recolhido (os relatórios da Verti são longos)

const diaDaSemana = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long' })

function Corpo({ children }) {
  const [aberto, setAberto] = useState(false)
  const longo = children.length > LONGO
  return (
    <>
      <p className={`whitespace-pre-line break-words text-sm leading-relaxed ${longo && !aberto ? 'line-clamp-6' : ''}`}><Texto>{children}</Texto></p>
      {longo && <button onClick={() => setAberto(a => !a)} aria-expanded={aberto} className="self-start min-h-[32px] text-xs font-bold underline">{aberto ? 'Mostrar menos' : 'Ver tudo'}</button>}
    </>
  )
}

function Balao({ m }) {
  return (
    <li className={`flex items-end gap-2 ${m.verti ? 'flex-row-reverse' : ''}`}>
      <Avatar nome={m.autor} className="w-8 h-8" />
      <div className={`min-w-0 max-w-[560px] rounded-2xl px-3.5 py-2.5 flex flex-col gap-1 ${m.verti ? 'bg-[#FFE680] rounded-br-sm' : 'bg-white rounded-bl-sm'}`}>
        <div className="text-[11px] font-bold">{m.autor}{m.encaminhada && <span className="font-semibold text-[#5b5e66]"> · encaminhada</span>}</div>
        {m.midia && <div className="text-xs font-semibold text-[#5b5e66] break-words">[{rotuloDaMidia(m)}]{m.arquivo && ` ${m.arquivo}`}</div>}
        {m.texto && <Corpo>{m.texto}</Corpo>}
        {m.transcricao && (
          <div className="rounded-xl bg-[#F4F3EF] px-3 py-2">
            <div className="text-[11px] font-bold text-[#5b5e66]">{m.midia === 'áudio' ? 'Transcrição do áudio' : 'Texto do documento'}</div>
            <Corpo>{m.transcricao}</Corpo>
          </div>
        )}
        <div className="text-[11px] text-[#55575e]">{m.hora}</div>
      </div>
    </li>
  )
}

function Cobrancas({ obra }) {
  const fila = montarFila([obra])
  return (
    <aside className="flex-[1_1_280px] flex flex-col gap-4">
      <Cartao className="flex flex-col gap-2">
        <h2 className="text-sm font-extrabold">Cobranças abertas <span className="text-[#5b5e66]">{fila.length}</span></h2>
        {fila.length === 0 && <p className="text-[13px] text-[#5b5e66]">{obra.relatorio ? 'Nenhuma cobrança aberta no último relatório.' : 'Este grupo ainda não tem lista de cobranças.'}</p>}
        <ul className="flex flex-col">
          {fila.map(c => {
            const [tom, prazo] = seloDoPrazo(c)
            return (
              <li key={c.id} className="flex flex-col items-start gap-1.5 py-3 border-t border-[#EFEDE6] first:border-t-0">
                <span className="text-[13px] leading-relaxed break-words"><span className="font-bold text-[#163C78]">{c.responsavel || 'Sem responsável'}</span>: <Texto>{c.oQue}</Texto></span>
                {c.resposta && <span className="text-xs text-[#5b5e66]">Resposta até agora: {c.resposta}</span>}
                <span className="flex flex-wrap items-center gap-2">
                  <Selo tom={tom}>{prazo}</Selo>
                  {c.espera !== null && <span className="text-[11px] text-[#5b5e66]">{c.espera === 0 ? 'cobrado hoje' : `espera há ${dias(c.espera)}`}</span>}
                </span>
              </li>
            )
          })}
        </ul>
      </Cartao>
    </aside>
  )
}

export default function Conversas({ painel, obraId, abrirConversa }) {
  const obras = [...painel.obras].sort((a, b) => (b.ultimaConversa ?? '').localeCompare(a.ultimaConversa ?? '') || a.nome.localeCompare(b.nome, 'pt-BR'))
  const obra = obras.find(o => o.id === obraId) || obras[0]
  const [estado, setEstado] = useState({ id: null, conversa: null, erro: null })
  const [tentativa, setTentativa] = useState(0)
  const [busca, setBusca] = useState('')
  const rolagem = useRef(null)
  const id = obra?.id

  // Só a conversa aberta é buscada, e nada fica guardado no navegador.
  useEffect(() => {
    if (!id) return
    const controle = new AbortController()
    buscarConversa(id, controle.signal)
      .then(conversa => setEstado({ id, conversa, erro: null }))
      .catch(e => { if (!controle.signal.aborted) setEstado({ id, conversa: null, erro: e.message }) })
    return () => controle.abort()
  }, [id, painel.geradoEm, tentativa])

  const atual = estado.id === id ? estado : { conversa: null, erro: null }
  const lista = useMemo(() => montarDias(atual.conversa?.mensagens, busca), [atual.conversa, busca])

  // Como no WhatsApp: abre na mensagem mais recente.
  useEffect(() => { if (rolagem.current) rolagem.current.scrollTop = rolagem.current.scrollHeight }, [lista])

  if (!obra) return <Cartao><p className="text-sm">Nenhum grupo de obra ativo.</p></Cartao>
  const { conversa, erro } = atual

  return (
    <>
      <div className="flex gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
        {obras.map(o => (
          <button key={o.id} onClick={() => { setBusca(''); abrirConversa(o.id) }} aria-pressed={o.id === id}
            className={`flex-none min-h-[44px] rounded-full px-4 text-xs font-bold ${o.id === id ? 'bg-[#16181D] text-white' : 'bg-white text-[#3b3e46]'}`}>
            {o.nome}{o.compromissos.length ? ` · ${o.compromissos.length}` : ''}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Cartao className="flex-[3_1_440px] min-w-0 flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight">{obra.nome}</h2>
              <p className="text-[11px] text-[#5b5e66]">
                {obra.ultimaConversa ? `Última conversa da equipe em ${dataCurta(obra.ultimaConversa)}` : 'Sem conversa da equipe no grupo'}
                {conversa && ` · ${conversa.total > conversa.mensagens.length ? `as ${conversa.mensagens.length} mensagens mais recentes de ${conversa.total}` : `${conversa.total} mensagens`}`}
              </p>
            </div>
            <label className="flex-[1_1_200px] max-w-[320px] flex items-center gap-2 min-h-[44px] rounded-full border border-[#D9D5C9] px-4">
              <Search className="w-4 h-4 text-[#5b5e66]" />
              <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar nesta conversa" aria-label="Buscar nesta conversa"
                className="flex-1 min-w-0 bg-transparent text-[13px] outline-none" />
            </label>
          </div>

          {!conversa ? (
            <div className="flex flex-col items-start gap-3 rounded-2xl bg-[#F4F3EF] p-5">
              <p role="status" className="text-sm font-semibold">{erro || 'Buscando a conversa…'}</p>
              {erro && <button className={BOTAO_ESCURO} onClick={() => { setEstado({ id: null, conversa: null, erro: null }); setTentativa(t => t + 1) }}>Tentar de novo</button>}
            </div>
          ) : (
            <div ref={rolagem} tabIndex={0} aria-label={`Mensagens de ${obra.nome}`} className="h-[70vh] overflow-y-auto rounded-2xl bg-[#EFEDE6] p-3.5 flex flex-col gap-4">
              {lista.length === 0 && <p className="text-sm">{busca.trim() ? 'Nenhuma mensagem com este texto.' : 'Nenhuma mensagem guardada deste grupo.'}</p>}
              {lista.map(d => (
                <section key={d.dia} className="flex flex-col gap-2.5">
                  <h3 className="self-center rounded-full bg-white px-3 py-1 text-[11px] font-bold">{dataCurta(d.dia)}/{d.dia.slice(0, 4)}, {diaDaSemana(d.dia)}</h3>
                  <ul className="flex flex-col gap-2.5">{d.mensagens.map((m, i) => <Balao key={i} m={m} />)}</ul>
                </section>
              ))}
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-[#5b5e66]">
            Fotos, vídeos e arquivos não ficam guardados. Telefones, documentos pessoais, placas e e-mails são ocultados antes de chegar à tela.
          </p>
        </Cartao>
        <Cobrancas obra={obra} />
      </div>
    </>
  )
}
