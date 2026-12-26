import { INDICADORES, PESSOA_DEMO } from '../../lib/vertiDados'
import { Avatar, Cartao } from './ui'

// Módulo FUTURO: só exemplo. Medir pessoas reais depende de decisão do dono do produto
// (finalidade, público, revisão e contestação). Sem ranking: ordem alfabética.
export default function Indicadores({ perfil }) {
  const lista = perfil === 'colaborador' ? INDICADORES.filter(p => p.nome === PESSOA_DEMO)
    : perfil === 'lider' ? INDICADORES.filter(p => p.area === 'Obras')
    : INDICADORES
  return (
    <>
      <div className="text-[13px] bg-[#FFF4C2] rounded-2xl px-4 py-3">
        Módulo futuro, só com nomes e números inventados. Nada de pessoas reais será calculado sem decisão sobre finalidade, público, revisão e contestação.
      </div>
      <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
        {lista.map(p => (
          <Cartao key={p.nome} className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2.5">
              <Avatar nome={p.nome} className="w-10 h-10" />
              <div><div className="text-sm font-extrabold">{p.nome}</div><div className="text-[11px] text-[#5b5e66]">{p.area}</div></div>
            </div>
            <div className="flex justify-between gap-2">
              {[[p.respostas, 'respostas'], [p.mediana, 'tempo mediano'], [p.abertas, 'abertas']].map(([v, r]) => (
                <div key={r}><div className="text-xl font-extrabold">{v}</div><div className="text-[11px] text-[#5b5e66]">{r}</div></div>
              ))}
            </div>
            <div className="flex h-2.5 gap-0.5 rounded-full overflow-hidden">
              <span className="bg-[#2E8B57]" style={{ flex: p.corroboradas }} />
              <span className="bg-[#C0392B]" style={{ flex: p.contraditas }} />
              <span className="bg-[#D9D5C9]" style={{ flex: p.naoVerificaveis }} />
            </div>
            <div className="text-[11px] text-[#44464d]">{p.corroboradas} corroboradas · {p.contraditas} contraditas · {p.naoVerificaveis} não verificáveis</div>
          </Cartao>
        ))}
      </div>
    </>
  )
}
