import { useMemo } from 'react'
import { buscarObra } from '../../lib/vertiApi'
import { montarCalendario, nomeDoEquipamento, separarNoTempo, dataPorExtenso } from '../../lib/vertiCalendario'
import { blocosDoDiario, montarHistorico } from '../../lib/vertiHistorico'
import { dataCurta } from '../../lib/vertiRelatorios'
import { Evento } from './Evento'
import { Aguarde, useLeitura } from './useLeitura'
import { BOTAO_CLARO, Cartao, Corrido, Dobra, Escolha, Selo, Texto } from './ui'

const LIMITE = 4 // datas de cada lado na ficha; o resto está no calendário

function Tabela({ cabecalho, linhas, larga = false }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela">
      <table className={`w-full text-left text-[13px] ${larga ? 'min-w-[520px]' : ''}`}>
        <thead><tr>{cabecalho.map((c, i) => <th key={i} scope="col" className="pb-1.5 pr-3 text-[11px] font-bold text-[#5b5e66]">{c}</th>)}</tr></thead>
        <tbody>{linhas.map((l, i) => <tr key={i} className="border-t border-[#EFEDE6] align-top">{l.map((c, j) => <td key={j} className={`py-2 pr-3 ${j === 0 ? 'font-bold' : ''}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

function Diario({ texto }) {
  return (
    <div className="flex flex-col gap-3">
      {blocosDoDiario(texto).map((b, i) =>
        b.tipo === 'titulo' ? <h3 key={i} className="pt-1 text-sm font-extrabold"><Texto>{b.texto}</Texto></h3>
          : b.tipo === 'lista' ? <ul key={i} className="flex flex-col gap-1">{b.itens.map((t, j) => <li key={j} className="pl-3 border-l-2 border-[#E6E3DA] break-words"><Texto>{t}</Texto></li>)}</ul>
            : b.tipo === 'tabela' ? <Tabela key={i} larga cabecalho={b.cabecalho} linhas={b.linhas.map(l => l.map((c, j) => <Texto key={j}>{c}</Texto>))} />
              : <Corrido key={i}>{b.texto}</Corrido>)}
    </div>
  )
}

// Data real manda; a prevista aparece como prevista; sem nenhuma, a tela diz isso.
const quando = (real, prevista, hoje) =>
  real ? dataCurta(real)
    : prevista ? <>{dataCurta(prevista)} <span className={prevista < hoje ? 'text-[#8a1c14]' : 'text-[#5b5e66]'}>{prevista < hoje ? 'previsto, passou' : 'previsto'}</span></>
      : <span className="text-[#8a1c14]">sem data</span>

function Ficha({ obra, dados, painel, ir }) {
  const calendario = useMemo(() => montarCalendario(dados, painel), [dados, painel])
  const tempo = separarNoTempo(calendario.eventos)
  const { equipamentos, dossies } = dados.obras[0] ?? {}
  const cidades = [...new Set((dossies ?? []).map(d => d.cidade).filter(Boolean))]
  const aviso = calendario.avisos[0]
  const proximas = [...tempo.hoje, ...tempo.previsto]
  return (
    <>
      <Cartao className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">{obra.nome}</h2>
          <p className="text-[11px] text-[#5b5e66] break-words">{[obra.codigo, obra.cliente, ...cidades].filter(Boolean).join(' · ')}</p>
        </div>
        {equipamentos?.length
          ? <Tabela cabecalho={['Equipamento', 'Montagem', 'Início', 'Término']} linhas={equipamentos.map(e => [
            <>{nomeDoEquipamento(e)}<span className="block text-[11px] font-medium text-[#5b5e66]">{e.etapa}</span></>, e.avanco === null ? 'sem checklist' : `${String(e.avanco).replace('.', ',')}%`,
            quando(e.inicio_real, e.inicio_previsto, calendario.hoje), quando(e.termino_real, e.termino_previsto, calendario.hoje),
          ])} />
          : <p className="text-[13px] font-semibold text-[#8a1c14]">Nenhum equipamento desta obra está cadastrado no HUB.</p>}
        {aviso?.conferir.map(f => <p key={f} className="text-[13px] font-semibold text-[#8a1c14]">A corrigir no HUB: {f}</p>)}
        {dados.obras[0]?.diario?.texto && <Dobra titulo="Diário da obra, escrito pela Verti"><Diario texto={dados.obras[0].diario.texto} /></Dobra>}
      </Cartao>

      <Cartao className="flex flex-col gap-1">
        <h2 className="text-sm font-extrabold">Datas da obra</h2>
        {tempo.passou.length + proximas.length === 0 && <p className="py-2 text-[13px] text-[#5b5e66]">Nenhuma data futura ou vencida registrada.</p>}
        <ul>{[...tempo.passou.slice(0, LIMITE), ...proximas.slice(0, LIMITE)].map(e => <Evento key={e.id} e={e} comObra={false} />)}</ul>
        {aviso?.falta.map(f => <p key={f} className="text-[13px] text-[#8a1c14]">{f}</p>)}
        <button className={`${BOTAO_CLARO} mt-2`} onClick={() => ir('calendario', obra.id)}>Ver no calendário</button>
      </Cartao>
    </>
  )
}

function DoDia({ d }) {
  return (
    <>
      {d.relatorio
        ? <div className="text-sm leading-relaxed"><Corrido>{d.relatorio.texto}</Corrido></div>
        : <p className="text-[13px] text-[#5b5e66]">Neste dia não houve relatório da conversa.</p>}
      {d.acompanhamento && <Dobra titulo={`Acompanhamento pelo HUB${d.acompanhamento.foiPostado ? '' : ', rascunho'}`}><Corrido>{d.acompanhamento.texto}</Corrido></Dobra>}
      {d.notas.length > 0 && <Dobra titulo="Notas de quem preparou o relatório">{d.notas.map((n, i) => <Corrido key={i}>{n}</Corrido>)}</Dobra>}
    </>
  )
}

function Historico({ obra, dados, dia, ir }) {
  const dias = useMemo(() => montarHistorico(dados), [dados])
  if (!dias.length) return (
    <Cartao className="flex flex-col items-start gap-3">
      <p className="text-sm font-semibold">Esta obra ainda não tem relatório.</p>
      <p className="text-[13px] text-[#5b5e66]">A Verti posta de segunda a sexta, às 16h. O primeiro aparece aqui no mesmo dia.</p>
      <button className={BOTAO_CLARO} onClick={() => ir('conversas', obra.id)}>Abrir a conversa do grupo</button>
    </Cartao>
  )
  const atual = dias.find(d => d.data === dia) ?? dias[0]
  return (
    <Cartao className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold tracking-tight">{dataPorExtenso(atual.data)}</h2>
        {atual.relatorio && <Selo tom={atual.relatorio.foiPostado ? 'verde' : 'neutro'}>{atual.relatorio.foiPostado ? 'Postado no grupo' : 'Rascunho, não postado'}</Selo>}
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Dias com relatório">
        {dias.map(d => (
          <button key={d.data} onClick={() => ir('relatorios', obra.id, d.data)} aria-pressed={d === atual}
            className={`flex-none min-h-[44px] rounded-full px-4 text-xs font-bold ${d === atual ? 'bg-[#16181D] text-white' : 'bg-[#F4F3EF] text-[#3b3e46]'}`}>
            {dataCurta(d.data)}{d.relatorio && !d.relatorio.foiPostado && ' · rascunho'}
          </button>
        ))}
      </div>
      <DoDia key={atual.data} d={atual} />
    </Cartao>
  )
}

export default function Relatorios({ painel, obraId, dia, ir }) {
  const obras = [...painel.obras].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const obra = obras.find(o => o.id === obraId) || obras[0]
  const { dado, erro, tentar } = useLeitura(s => (obra ? buscarObra(obra.id, s) : Promise.resolve(null)), `${obra?.id}|${painel.geradoEm}`)
  if (!obra) return <Cartao><p className="text-sm">Nenhum grupo de obra ativo.</p></Cartao>

  return (
    <>
      <div className="flex">
        <Escolha id="verti-rel-obra" rotulo="Obra" valor={obra.id} mudar={id => ir('relatorios', id)} opcoes={obras.map(o => ({ id: o.id, nome: o.nome }))} />
      </div>
      {!dado ? <Aguarde erro={erro} tentar={tentar}>Buscando os relatórios da obra…</Aguarde> : (
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex-[3_1_440px] min-w-0 flex flex-col gap-4"><Historico obra={obra} dados={dado} dia={dia} ir={ir} /></div>
          <div className="flex-[2_1_360px] min-w-0 flex flex-col gap-4"><Ficha obra={obra} dados={dado} painel={painel} ir={ir} /></div>
        </div>
      )}
      <p className="text-[11px] leading-relaxed text-[#5b5e66]">
        O histórico de relatórios começa em 21/12/2026. A porcentagem da montagem é a do checklist do montador no HUB. Valores em dinheiro, telefones e documentos pessoais são ocultados antes de chegar à tela.
      </p>
    </>
  )
}
