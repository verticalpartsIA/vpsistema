import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buscarCalendario } from '../../lib/vertiApi'
import {
  TIPOS, dataPorExtenso, diasDoMes, filtrarEventos, montarCalendario, nomeCurto, nomeDoMes, nosProximos, separarNoTempo, somarMes,
} from '../../lib/vertiCalendario'
import { Evento, TEMPO } from './Evento'
import { Aguarde, useLeitura } from './useLeitura'
import { BOTAO_CLARO, Cartao, Escolha, Filtros, Numeros } from './ui'

const LIMITE = 5 // quantos eventos cada coluna mostra antes do "ver mais"
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const ORDEM = ['passou', 'hoje', 'previsto', 'feito']
const quantos = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

function Dia({ dia, eventos, feriado, hoje, escolhido, comObra, escolher }) {
  const lista = [...eventos].sort((a, b) => ORDEM.indexOf(a.situacao) - ORDEM.indexOf(b.situacao))
  const numero = Number(dia.iso.slice(8))
  return (
    <button onClick={() => escolher(dia.iso)} aria-pressed={escolhido} aria-current={dia.iso === hoje ? 'date' : undefined}
      aria-label={`${dataPorExtenso(dia.iso)}: ${quantos(lista.length, 'evento', 'eventos')}${feriado ? `, feriado, ${feriado}` : ''}`}
      className={`min-w-0 min-h-[58px] md:min-h-[112px] flex flex-col items-stretch gap-1 rounded-xl border-2 p-1 md:p-1.5 text-left ${escolhido ? 'border-[#16181D]' : 'border-transparent'} ${dia.doMes ? 'bg-[#F4F3EF]' : 'bg-transparent opacity-50'}`}>
      <span className="flex items-center gap-1 min-w-0">
        <span className={`flex-none inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-extrabold ${dia.iso === hoje ? 'bg-[#16181D] text-brand' : ''}`}>{numero}</span>
        {feriado && <span className="hidden md:block truncate text-[10px] font-bold text-[#8a1c14]">{feriado}</span>}
        {feriado && <span className="md:hidden text-[10px] font-bold text-[#8a1c14]">F</span>}
      </span>
      <span className="md:hidden flex flex-wrap gap-0.5 px-0.5">
        {lista.slice(0, 6).map(e => <span key={e.id} className={`w-1.5 h-1.5 rounded-full ${TEMPO[e.situacao].ponto}`} />)}
      </span>
      <span className="hidden md:flex flex-col gap-1">
        {lista.slice(0, 3).map(e => (
          <span key={e.id} className="flex items-start gap-1 rounded-md bg-white px-1.5 py-1 text-[10px] leading-tight">
            <span className={`flex-none mt-0.5 w-2 h-2 rounded-full ${TEMPO[e.situacao].ponto}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{nomeCurto(e)}</span>
              {comObra && <span className="block truncate font-medium text-[#5b5e66]">{e.obra}</span>}
            </span>
          </span>
        ))}
        {lista.length > 3 && <span className="px-1.5 text-[10px] font-bold text-[#5b5e66]">mais {lista.length - 3}</span>}
      </span>
    </button>
  )
}

function Coluna({ titulo, ponto, eventos, vazio, comObra, children }) {
  const [todos, setTodos] = useState(false)
  return (
    <Cartao className="flex-[1_1_300px] min-w-0 flex flex-col gap-1">
      <h2 className="flex items-center gap-2 text-sm font-extrabold"><span className={`w-2.5 h-2.5 rounded-full ${ponto}`} />{titulo} <span className="text-[#5b5e66]">{eventos.length}</span></h2>
      {eventos.length === 0 && <p className="py-2 text-[13px] text-[#5b5e66]">{vazio}</p>}
      <ul>{(todos ? eventos : eventos.slice(0, LIMITE)).map(e => <Evento key={e.id} e={e} comObra={comObra} />)}</ul>
      {eventos.length > LIMITE && (
        <button onClick={() => setTodos(t => !t)} aria-expanded={todos} className="self-start min-h-[44px] text-xs font-bold underline">
          {todos ? 'Mostrar menos' : `Ver mais ${eventos.length - LIMITE}`}
        </button>
      )}
      {children}
    </Cartao>
  )
}

function DoDia({ dia, eventos, registros, feriado, comObra, ir }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-[#F4F3EF] p-4" aria-live="polite">
      <h3 className="text-sm font-extrabold">{dataPorExtenso(dia)}{feriado && <span className="text-[#8a1c14]"> · feriado, {feriado}</span>}</h3>
      {eventos.length === 0 && <p className="text-[13px] text-[#5b5e66]">Nenhuma data registrada para este dia.</p>}
      <ul>{eventos.map(e => <Evento key={e.id} e={e} comData={false} comObra={comObra} />)}</ul>
      {registros.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-xs font-extrabold">No grupo, neste dia</h4>
          <div className="flex flex-wrap gap-2">
            {registros.map(r => (
              <button key={`${r.obraId}-${r.relatorio ? 'r' : 'c'}`} onClick={() => (r.relatorio ? ir('relatorios', r.obraId, dia) : ir('conversas', r.obraId))}
                className="min-h-[44px] rounded-full bg-white px-4 text-xs font-bold">
                {comObra && `${r.obra}: `}{r.relatorio ? 'relatório postado' : quantos(r.mensagens, 'mensagem da equipe', 'mensagens da equipe')}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Calendario({ painel, obraId, ir }) {
  const { dado, erro, tentar } = useLeitura(buscarCalendario, painel.geradoEm)
  const calendario = useMemo(() => dado && montarCalendario(dado, painel), [dado, painel])
  const [mes, setMes] = useState(null)
  const [dia, setDia] = useState(null)
  const [tipo, setTipo] = useState('')

  if (!calendario) return <Aguarde erro={erro} tentar={tentar}>Buscando as datas das obras…</Aguarde>

  const { hoje, feriados } = calendario
  const obras = [...painel.obras].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const obra = obras.some(o => o.id === obraId) ? obraId : ''
  const daObra = filtrarEventos(calendario.eventos, { obra })
  const eventos = filtrarEventos(daObra, { tipo })
  const registros = calendario.registros.filter(r => !obra || r.obraId === obra)
  const avisos = calendario.avisos.filter(a => !obra || a.obraId === obra)
  const tempo = separarNoTempo(eventos)
  const mesAtual = mes ?? hoje.slice(0, 7)
  const noDia = (iso) => eventos.filter(e => e.data === iso)
  const mudarMes = (n) => { const novo = somarMes(mesAtual, n); setMes(novo); setDia(null) }
  const escolher = (iso) => { setDia(iso); setMes(iso.slice(0, 7)) }

  return (
    <>
      <Numeros lista={[
        ['Passaram sem confirmação', tempo.passou.length], ['Para hoje', tempo.hoje.length],
        ['Nos próximos 7 dias', nosProximos(eventos, hoje, 7)], ['Nos próximos 30 dias', nosProximos(eventos, hoje, 30)],
        [obra ? 'Avisos de data faltando' : 'Obras com data faltando', obra ? avisos.reduce((t, a) => t + a.falta.length, 0) : avisos.filter(a => a.falta.length).length],
      ]} />

      <div className="flex">
        <Escolha id="verti-cal-obra" rotulo="Obra" todos="Todas as obras" valor={obra} mudar={id => ir('calendario', id)} opcoes={obras.map(o => ({ id: o.id, nome: o.nome }))} />
      </div>
      <Filtros atual={tipo} escolher={setTipo} opcoes={[{ id: '', nome: 'Tudo', n: daObra.length }, ...TIPOS.map(t => ({ ...t, n: filtrarEventos(daObra, { tipo: t.id }).length }))]} />

      <Cartao className="flex flex-col gap-4 !p-3 md:!p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold tracking-tight">{nomeDoMes(mesAtual)}</h2>
          <div className="flex items-center gap-2">
            <button className={`${BOTAO_CLARO} !px-3`} onClick={() => mudarMes(-1)} aria-label="Mês anterior"><ChevronLeft className="w-4 h-4" /></button>
            <button className={BOTAO_CLARO} onClick={() => escolher(hoje)}>Hoje</button>
            <button className={`${BOTAO_CLARO} !px-3`} onClick={() => mudarMes(1)} aria-label="Próximo mês"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-[#5b5e66]">
          {['feito', 'hoje', 'previsto', 'passou'].map(s => <span key={s} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${TEMPO[s].ponto}`} />{TEMPO[s].rotulo}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {SEMANA.map(s => <span key={s} className="px-1 text-center md:text-left text-[11px] font-bold text-[#5b5e66]">{s}</span>)}
          {diasDoMes(mesAtual).map(d => (
            <Dia key={d.iso} dia={d} eventos={noDia(d.iso)} feriado={feriados.get(d.iso)} hoje={hoje} escolhido={d.iso === dia} comObra={!obra} escolher={escolher} />
          ))}
        </div>
        {dia
          ? <DoDia dia={dia} eventos={noDia(dia)} registros={registros.filter(r => r.data === dia)} feriado={feriados.get(dia)} comObra={!obra} ir={ir} />
          : <p className="text-[13px] text-[#5b5e66]">Escolha um dia para ver os detalhes, o relatório e a conversa do grupo.</p>}
      </Cartao>

      <div className="flex flex-wrap items-start gap-4">
        <Coluna key={`p${obra}${tipo}`} titulo="Passou sem confirmação" ponto={TEMPO.passou.ponto} eventos={tempo.passou} vazio="Nenhuma data vencida sem registro." comObra={!obra}>
          {tempo.vencidas > 0 && (
            <button onClick={() => ir('pendencias')} className="self-start min-h-[44px] text-left text-xs font-bold underline">
              {quantos(tempo.vencidas, 'cobrança ou prazo vencido', 'cobranças e prazos vencidos')} à parte: ver em Aguardando resposta
            </button>
          )}
        </Coluna>
        <Coluna key={`h${obra}${tipo}`} titulo="Hoje" ponto={TEMPO.hoje.ponto} eventos={tempo.hoje} vazio="Nenhuma data marcada para hoje." comObra={!obra} />
        <Coluna key={`f${obra}${tipo}`} titulo="Vem pela frente" ponto={TEMPO.previsto.ponto} eventos={tempo.previsto} vazio="Nenhuma data futura registrada. Veja abaixo o que falta." comObra={!obra} />
      </div>

      {avisos.length > 0 && (
        <Cartao className="flex flex-col gap-1">
          <h2 className="text-sm font-extrabold">Datas que faltam</h2>
          <p className="text-[13px] text-[#5b5e66]">Estas obras têm trabalho que não aparece no calendário, porque ninguém registrou a data.</p>
          <ul className="flex flex-col">
            {avisos.map(a => (
              <li key={a.obraId} className="flex flex-col gap-0.5 py-3 border-t border-[#EFEDE6] first:border-t-0 text-[13px]">
                <span className="font-bold text-[#163C78]">{a.obra}</span>
                {a.falta.map(f => <span key={f}>{f}</span>)}
                {a.conferir.map(f => <span key={f} className="font-semibold text-[#8a1c14]">A corrigir no HUB: {f}</span>)}
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      <p className="text-[11px] leading-relaxed text-[#5b5e66]">
        As datas vêm do VP HUB (equipamentos, checklist e diário do montador, vistorias, Importação e rastreio do navio), das cobranças do grupo e do diário da obra. Data combinada só na conversa não aparece aqui. Feriados nacionais.
      </p>
    </>
  )
}
