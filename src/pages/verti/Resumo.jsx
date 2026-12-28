import { useState } from 'react'
import { FILTROS, dataCurta } from '../../lib/vertiRelatorios'
import { Cartao, Dobra, Filtros, Numeros, Selo, Texto, seloDoPrazo } from './ui'

const LIMITE = 5 // quantos prazos vencidos aparecem antes do "ver mais"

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
  const [tom, rotulo] = seloDoPrazo(c)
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

export default function Resumo({ painel }) {
  const [filtro, setFiltro] = useState('todas')
  const { totais } = painel
  const obras = painel.obras.filter(FILTROS.find(f => f.id === filtro).passa)

  return (
    <>
      <Numeros lista={[
        ['Obras com novidade', totais.novidade], ['Problemas', totais.problemas], ['Prazos vencidos', totais.vencidos],
        ['Vencem hoje', totais.hoje], ['Perguntas em aberto', totais.perguntas],
      ]} />
      <Filtros atual={filtro} escolher={setFiltro} opcoes={FILTROS.map(f => ({ ...f, n: painel.obras.filter(f.passa).length }))} />

      {obras.length === 0
        ? <Cartao><p className="text-sm">Nenhuma obra neste filtro.</p></Cartao>
        : <div className="grid gap-4 items-start grid-cols-1 xl:grid-cols-2">{obras.map(o => <Obra key={o.id} o={o} />)}</div>}

      <p className="text-[11px] text-[#5b5e66]">
        Os relatórios saem de segunda a sexta, às 16h. Os prazos são contados até hoje, com a situação que constava no dia do relatório.
      </p>
    </>
  )
}
