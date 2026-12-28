import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, RefreshCw } from 'lucide-react'
import { buscarRelatorios } from '../../lib/vertiApi'
import { FILTROS, dataCurta, montarPainel, pedacos } from '../../lib/vertiRelatorios'
import { BOTAO_CLARO, BOTAO_ESCURO, Cartao, Selo } from './ui'

const LIMITE = 5 // quantos prazos vencidos aparecem antes do "ver mais"

const dias = (n) => (n === 1 ? '1 dia' : `${n} dias`)
const horario = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function Texto({ children }) {
  return pedacos(children).map((p, i) =>
    p.tipo === 'negrito' ? <strong key={i} className="font-extrabold">{p.texto}</strong>
      : p.tipo === 'pessoa' ? <span key={i} className="font-bold text-[#163C78]">{p.texto}</span>
        : p.tipo === 'link' ? <a key={i} href={p.texto} target="_blank" rel="noreferrer" className="font-bold underline">abrir no HUB</a>
          : <span key={i}>{p.texto}</span>)
}

function Secao({ titulo, n, cor, children }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 text-xs font-extrabold">
        <span className={`w-2.5 h-2.5 rounded-full ${cor}`} />{titulo}<span className="text-[#5b5e66]">{n}</span>
      </h3>
      {children}
    </div>
  )
}

function Itens({ lista }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {lista.map((t, i) => <li key={i} className="text-[13px] leading-relaxed pl-3 border-l-2 border-[#E6E3DA]"><Texto>{t}</Texto></li>)}
    </ul>
  )
}

function Compromisso({ c }) {
  const [tom, rotulo] = c.quando === 'vencido' ? ['vermelho', `há ${dias(c.atraso)}`]
    : c.quando === 'hoje' ? ['amarelo', 'vence hoje']
      : c.quando === 'a_vencer' ? ['neutro', `até ${c.prazo}`] : ['neutro', c.prazo || 'sem data']
  return (
    <li className="flex items-start gap-3 py-2 border-t border-[#EFEDE6] first:border-t-0">
      <span className="flex-1 min-w-0 text-[13px] leading-relaxed">
        <span className="font-bold text-[#163C78]">{c.responsavel || 'Sem responsável'}</span>: {c.oQue}
        {c.resposta && <span className="block text-xs text-[#5b5e66]">Resposta: {c.resposta}</span>}
      </span>
      <Selo tom={tom}>{rotulo}</Selo>
    </li>
  )
}

function Dobra({ titulo, children }) {
  return (
    <details className="group rounded-2xl bg-[#F4F3EF]">
      <summary className="flex items-center justify-between gap-2 min-h-[44px] px-4 cursor-pointer text-xs font-bold list-none [&::-webkit-details-marker]:hidden">
        {titulo}<ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 text-[13px] leading-relaxed">{children}</div>
    </details>
  )
}

const Corrido = ({ children }) => <p className="whitespace-pre-line break-words"><Texto>{children}</Texto></p>

function Obra({ o }) {
  const [todos, setTodos] = useState(false)
  const urgentes = [...o.hoje, ...o.vencidos] // o de hoje vem antes; depois, o vencido há mais tempo
  const visiveis = todos ? urgentes : urgentes.slice(0, LIMITE)

  return (
    <Cartao className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold tracking-tight">{o.nome}</h2>
          <p className="text-[11px] text-[#5b5e66]">
            {o.ultimaConversa ? `Última conversa da equipe em ${dataCurta(o.ultimaConversa)}` : 'Sem conversa da equipe no grupo'}
          </p>
        </div>
        {o.relatorio && (
          <div className="flex flex-wrap gap-1.5">
            {o.novidade && <Selo tom="verde">Com novidade</Selo>}
            <Selo tom={o.relatorio.atrasado ? 'ambar' : 'neutro'}>Relatório de {dataCurta(o.relatorio.data)}</Selo>
            {!o.relatorio.foiPostado && <Selo>Rascunho</Selo>}
          </div>
        )}
      </div>

      {!o.relatorio && <p className="text-[13px] text-[#5b5e66]">Este grupo ainda não tem relatório da conversa.</p>}

      {o.problemas.length > 0 && <Secao titulo="Problemas" n={o.problemas.length} cor="bg-[#D93025]"><Itens lista={o.problemas} /></Secao>}

      {urgentes.length > 0 && (
        <Secao titulo="Prazo vencido ou para hoje" n={urgentes.length} cor="bg-brand">
          <ul>{visiveis.map((c, i) => <Compromisso key={i} c={c} />)}</ul>
          {urgentes.length > LIMITE && (
            <button onClick={() => setTodos(t => !t)} aria-expanded={todos} className="self-start min-h-[44px] text-xs font-bold underline">
              {todos ? 'Mostrar menos' : `Ver mais ${urgentes.length - LIMITE}`}
            </button>
          )}
        </Secao>
      )}

      {o.perguntas.length > 0 && <Secao titulo="Perguntas" n={o.perguntas.length} cor="bg-[#2456A6]"><Itens lista={o.perguntas} /></Secao>}

      <div className="flex flex-col gap-2">
        {o.depois.length > 0 && <Dobra titulo={`Outros compromissos (${o.depois.length})`}><ul>{o.depois.map((c, i) => <Compromisso key={i} c={c} />)}</ul></Dobra>}
        {o.acompanhamento && <Dobra titulo={`Diário e checklist no HUB, ${dataCurta(o.acompanhamento.data)}`}><Corrido>{o.acompanhamento.texto}</Corrido></Dobra>}
        {o.notas.length > 0 && <Dobra titulo="Notas de quem preparou o relatório">{o.notas.map((n, i) => <Corrido key={i}>{n}</Corrido>)}</Dobra>}
        {o.relatorio && <Dobra titulo="Texto completo do relatório"><Corrido>{o.relatorio.texto}</Corrido></Dobra>}
      </div>
    </Cartao>
  )
}

export default function Resumo() {
  const [painel, setPainel] = useState(null)
  const [erro, setErro] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState('todas')
  const pedido = useRef(null)

  const carregar = useCallback(async () => {
    pedido.current?.abort()
    const controle = new AbortController()
    pedido.current = controle
    setCarregando(true)
    try {
      const resposta = await buscarRelatorios(controle.signal)
      if (controle.signal.aborted) return
      setPainel(montarPainel(resposta))
      setErro(null)
    } catch (e) {
      if (controle.signal.aborted) return
      setErro(e.message)
    }
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
    return () => pedido.current?.abort()
  }, [carregar])

  if (!painel) {
    return (
      <Cartao className="flex flex-col items-start gap-3">
        <p role="status" className="text-sm font-semibold">{carregando ? 'Buscando os relatórios das obras…' : erro}</p>
        {!carregando && <button className={BOTAO_ESCURO} onClick={carregar}>Tentar de novo</button>}
      </Cartao>
    )
  }

  const { totais } = painel
  const ativo = FILTROS.find(f => f.id === filtro)
  const obras = painel.obras.filter(ativo.passa)
  const numeros = [
    ['Obras com novidade', totais.novidade], ['Problemas', totais.problemas], ['Prazos vencidos', totais.vencidos],
    ['Vencem hoje', totais.hoje], ['Perguntas em aberto', totais.perguntas],
  ]

  return (
    <>
      <section className="bg-brand rounded-3xl p-5 flex flex-wrap gap-3">
        {numeros.map(([nome, n]) => (
          <div key={nome} className="flex-[1_1_120px]">
            <div className="text-4xl font-extrabold leading-tight">{n}</div>
            <div className="text-xs font-bold">{nome}</div>
          </div>
        ))}
      </section>

      {erro && <p role="alert" className="text-[13px] font-semibold bg-[#FBDCD9] text-[#8a1c14] rounded-2xl px-4 py-3">{erro} Abaixo está o que foi lido antes.</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTROS.map(f => (
            <button key={f.id} onClick={() => setFiltro(f.id)} aria-pressed={f.id === filtro}
              className={`min-h-[44px] rounded-full px-4 text-[13px] font-bold ${f.id === filtro ? 'bg-[#16181D] text-white' : 'bg-white border border-[#E6E3DA]'}`}>
              {f.nome} {painel.obras.filter(f.passa).length}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {painel.geradoEm && <span className="text-[11px] text-[#5b5e66]">Lido em {horario(painel.geradoEm)}</span>}
          <button className={`${BOTAO_CLARO} flex items-center gap-2`} onClick={carregar} disabled={carregando}>
            <RefreshCw className={`w-4 h-4 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
          </button>
        </div>
      </div>

      {obras.length === 0
        ? <Cartao><p className="text-sm">Nenhuma obra neste filtro.</p></Cartao>
        : <div className="grid gap-4 items-start grid-cols-1 xl:grid-cols-2">{obras.map(o => <Obra key={o.id} o={o} />)}</div>}

      <p className="text-[11px] text-[#5b5e66]">
        Os relatórios saem de segunda a sexta, às 16h. Os prazos são contados até hoje, com a situação que constava no dia do relatório.
      </p>
    </>
  )
}
