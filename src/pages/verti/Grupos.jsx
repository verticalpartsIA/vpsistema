import { useState } from 'react'
import { DIAS_PARADO, dataCurta } from '../../lib/vertiRelatorios'
import { BOTAO_CLARO, Cartao, Dobra, Filtros, Numeros, Selo, dias } from './ui'

const FILTROS = [
  { id: 'todos', nome: 'Todos', passa: () => true },
  { id: 'parados', nome: 'Parados', passa: o => o.parado },
  { id: 'ativos', nome: 'Com conversa recente', passa: o => !o.parado },
  { id: 'gestor-fora', nome: 'Gestor fora do grupo', passa: o => o.gestores.some(g => !g.noGrupo) },
]

// Grupo sem relatório não tem "0 cobranças": ainda não se sabe, e a tela mostra um traço.
const haQuanto = (o) => (o.semConversa === null ? 'Nenhuma' : o.semConversa === 0 ? 'hoje' : dias(o.semConversa))

function Grupo({ o, abrirConversa }) {
  return (
    <Cartao className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-extrabold leading-snug">{o.nome}</h2>
          <p className="text-[11px] text-[#5b5e66] break-words">{[o.codigo, o.cliente].filter(Boolean).join(' · ') || 'Obra não informada'}</p>
        </div>
        {o.parado && <Selo tom="ambar">Parado</Selo>}
      </div>

      <div className="flex justify-between gap-2">
        {[[haQuanto(o), o.ultimaConversa ? `desde a última conversa, ${dataCurta(o.ultimaConversa)}` : 'conversa da equipe até hoje'], [o.mensagens, 'mensagens'], [o.relatorio || o.compromissos.length ? o.compromissos.length : '—', 'cobranças']].map(([v, r]) => (
          <div key={r} className="first:flex-1"><div className="text-base font-extrabold whitespace-nowrap">{v}</div><div className="text-[11px] text-[#5b5e66]">{r}</div></div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-xs font-extrabold">Gestores da obra</h3>
        {o.gestores.length === 0 && <p className="text-xs text-[#5b5e66]">Ainda não informados.</p>}
        <ul className="flex flex-col gap-1">
          {o.gestores.map(g => (
            <li key={g.nome} className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">{g.nome}{!g.noGrupo && <Selo tom="vermelho">não está na lista do grupo</Selo>}</li>
          ))}
        </ul>
      </div>

      {o.pessoas.length > 0
        ? <Dobra titulo={`Pessoas no grupo (${o.pessoas.length})`}>{o.pessoas.join(', ')}</Dobra>
        : <Dobra titulo={`Lista de pessoas ainda não recebida. Já falaram: ${o.autores.length}`}>{o.autores.join(', ') || 'Ninguém falou no que foi lido.'}</Dobra>}

      <button className={`${BOTAO_CLARO} mt-auto`} onClick={() => abrirConversa(o.id)}>Abrir a conversa</button>
    </Cartao>
  )
}

export default function Grupos({ painel, abrirConversa }) {
  const [filtro, setFiltro] = useState('todos')
  // Quem está parado há mais tempo vem primeiro; grupo sem nenhuma conversa abre a lista.
  const obras = [...painel.obras].sort((a, b) => (b.semConversa ?? Infinity) - (a.semConversa ?? Infinity) || a.nome.localeCompare(b.nome, 'pt-BR'))
  const quantos = (id) => obras.filter(FILTROS.find(f => f.id === id).passa).length
  const visiveis = obras.filter(FILTROS.find(f => f.id === filtro).passa)

  return (
    <>
      <Numeros lista={[
        ['Grupos de obra', obras.length], ['Parados', quantos('parados')], ['Com conversa recente', quantos('ativos')],
        ['Com gestor fora do grupo', quantos('gestor-fora')], ['Sem lista de pessoas', obras.filter(o => !o.pessoas.length).length],
      ]} />
      <Filtros atual={filtro} escolher={setFiltro} opcoes={FILTROS.map(f => ({ ...f, n: quantos(f.id) }))} />
      {visiveis.length === 0 && <Cartao><p className="text-sm">Nenhum grupo neste filtro.</p></Cartao>}
      <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
        {visiveis.map(o => <Grupo key={o.id} o={o} abrirConversa={abrirConversa} />)}
      </div>
      <p className="text-[11px] text-[#5b5e66]">
        Parado é o grupo sem conversa da equipe há mais de {DIAS_PARADO} dias. As mensagens da própria Verti não contam.
      </p>
    </>
  )
}
