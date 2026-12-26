import { COBERTURA, Cartao, Sigla } from './ui'

export default function Grupos({ grupos }) {
  return (
    <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
      {grupos.map(g => (
        <Cartao key={g.id} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Sigla grupo={g} />
            <div><div className="text-sm font-extrabold">{g.nome}</div><div className="text-[11px] text-[#5b5e66]">{g.participantes}</div></div>
          </div>
          <dl className="text-xs leading-relaxed">
            <div><dt className="inline font-bold">Quem responde: </dt><dd className="inline">{g.quem}</dd></div>
            <div><dt className="inline font-bold">Leitura: </dt><dd className="inline">{COBERTURA[g.cobertura].rotulo}</dd></div>
            <div><dt className="inline font-bold">Prazo: </dt><dd className="inline">não definido</dd></div>
          </dl>
        </Cartao>
      ))}
    </div>
  )
}
