import { periodos, porGrupo, tempoOuTraco } from '../../lib/vertiMetricas'
import { BOTAO_CLARO, COBERTURA, Cartao, Selo, Sigla } from './ui'

export default function Grupos({ grupos, pedidos, respostas, abrirConversa }) {
  return (
    <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
      {porGrupo(grupos, periodos(respostas).atual, pedidos).map(g => (
        <Cartao key={g.id} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Sigla grupo={g} />
            <div><div className="text-sm font-extrabold">{g.nome}</div><div className="text-[11px] text-[#5b5e66]">{g.participantes}</div></div>
          </div>
          <div className="flex justify-between gap-2">
            {[[tempoOuTraco(g.mediana), 'mediana'], [tempoOuTraco(g.p90), '9 em 10 até'], [g.cobertura === 'indisponivel' ? '—' : g.n, 'respostas'], [g.cobertura === 'indisponivel' ? '—' : g.abertas, 'abertas']].map(([v, r]) => (
              <div key={r}><div className="text-base font-extrabold whitespace-nowrap">{v}</div><div className="text-[11px] text-[#5b5e66]">{r}</div></div>
            ))}
          </div>
          <div className="text-xs"><span className="font-bold">Quem responde: </span>{g.quem}</div>
          <Selo tom={COBERTURA[g.cobertura].tom}>{COBERTURA[g.cobertura].rotulo}</Selo>
          <button className={BOTAO_CLARO} onClick={() => abrirConversa(g.id)}>Abrir a conversa</button>
        </Cartao>
      ))}
    </div>
  )
}
