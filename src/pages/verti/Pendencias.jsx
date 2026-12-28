import { useState } from 'react'
import { dataCurta } from '../../lib/vertiRelatorios'
import { PRAZOS, filtrarFila, montarFila, pessoasDaFila } from '../../lib/vertiConversas'
import { Cartao, Escolha, Filtros, Numeros, Selo, Texto, dias, seloDoPrazo } from './ui'

function Item({ c, abrirConversa }) {
  const [tom, prazo] = seloDoPrazo(c)
  return (
    <li>
      <button onClick={() => abrirConversa(c.obraId)} className="w-full flex flex-wrap items-start gap-x-4 gap-y-2 text-left rounded-2xl p-3 hover:bg-[#F4F3EF]">
        <span className="flex-none w-24">
          <span className="block text-lg font-extrabold leading-tight">{c.espera === null ? '—' : c.espera === 0 ? 'hoje' : dias(c.espera)}</span>
          <span className="block text-[11px] text-[#5b5e66]">{c.desde ? `desde ${dataCurta(c.desde)}` : 'início não informado'}</span>
        </span>
        <span className="flex-[1_1_260px] min-w-0 flex flex-col gap-0.5">
          <span className="text-sm font-bold leading-snug break-words"><Texto>{c.oQue}</Texto></span>
          <span className="text-xs text-[#5b5e66]"><span className="font-bold text-[#163C78]">{c.responsavel || 'Sem responsável'}</span> · {c.obra}</span>
          {c.resposta && <span className="text-xs"><span className="font-bold">Resposta até agora: </span>{c.resposta}</span>}
        </span>
        <Selo tom={tom}>{prazo}</Selo>
      </button>
    </li>
  )
}

export default function Pendencias({ painel, abrirConversa }) {
  const [prazo, setPrazo] = useState('todas')
  const [pessoa, setPessoa] = useState('')
  const [obra, setObra] = useState('')

  const fila = montarFila(painel.obras)
  const escolhidas = filtrarFila(fila, { pessoa, obra })
  const visiveis = escolhidas.filter(PRAZOS.find(p => p.id === prazo).passa)
  const semLista = painel.obras.filter(o => o.compromissos.length === 0)
  const comLista = painel.obras.filter(o => o.compromissos.length > 0).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const quantas = (quando) => fila.filter(c => c.quando === quando).length

  return (
    <>
      <Numeros lista={[
        ['Cobranças abertas', fila.length], ['Prazo vencido', quantas('vencido')], ['Vencem hoje', quantas('hoje')],
        ['Sem data combinada', quantas('sem_data')], ['Obras com cobrança', comLista.length],
      ]} />

      <div className="flex flex-wrap items-end gap-3">
        <Escolha id="verti-pessoa" rotulo="Responsável" todos="Todas as pessoas" valor={pessoa} mudar={setPessoa}
          opcoes={pessoasDaFila(fila).map(p => ({ id: p.nome, ...p }))} />
        <Escolha id="verti-obra" rotulo="Obra" todos="Todas as obras" valor={obra} mudar={setObra}
          opcoes={comLista.map(o => ({ id: o.id, nome: o.nome, n: o.compromissos.length }))} />
      </div>
      <Filtros atual={prazo} escolher={setPrazo} opcoes={PRAZOS.map(p => ({ ...p, n: escolhidas.filter(p.passa).length }))} />

      <Cartao className="!p-2.5">
        {visiveis.length === 0
          ? <p className="p-3 text-sm">Nenhuma cobrança aberta neste filtro.</p>
          : <ul className="flex flex-col gap-1">{visiveis.map(c => <Item key={c.id} c={c} abrirConversa={abrirConversa} />)}</ul>}
      </Cartao>

      <p className="text-[11px] leading-relaxed text-[#5b5e66]">
        A cobrança fica aberta até alguém confirmar no grupo. O tempo é em dias corridos, desde a primeira cobrança. Resposta dada depois do último relatório aparece no próximo, às 16h.
        {semLista.length > 0 && ` Ainda sem lista de cobranças: ${semLista.map(o => o.nome).join(', ')}.`}
      </p>
    </>
  )
}
