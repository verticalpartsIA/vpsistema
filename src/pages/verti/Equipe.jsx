import { PESSOA_DEMO, CONFERENCIAS } from '../../lib/vertiDados'
import { periodos, porPessoa, tempoOuTraco } from '../../lib/vertiMetricas'
import { Avatar, Cartao } from './ui'

// Só exemplo. Medir pessoas reais depende de decisão do dono do produto
// (finalidade, público, revisão e contestação). Sem ranking: ordem alfabética.
export default function Equipe({ pedidos, respostas }) {
  const soEu = respostas.every(r => r.pessoa === PESSOA_DEMO)
  const pessoas = porPessoa(periodos(respostas).atual, pedidos).filter(p => !soEu || p.nome === PESSOA_DEMO)
  return (
    <>
      <div className="text-[13px] bg-[#FFF4C2] rounded-2xl px-4 py-3">
        Nomes e números inventados. Nada de pessoas reais será calculado sem decisão sobre finalidade, público, revisão e contestação.
      </div>
      {pessoas.length === 0 && <Cartao className="text-[13px]">Sem respostas no período.</Cartao>}
      <div className="grid gap-3.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
        {pessoas.map(p => {
          const c = CONFERENCIAS[p.nome]
          return (
            <Cartao key={p.nome} className="flex flex-col gap-3.5">
              <div className="flex items-center gap-2.5">
                <Avatar nome={p.nome} className="w-10 h-10" />
                <div><div className="text-sm font-extrabold">{p.nome}</div><div className="text-[11px] text-[#5b5e66]">{p.grupos} {p.grupos === 1 ? 'grupo' : 'grupos'} em 14 dias</div></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[[p.n, 'respostas'], [tempoOuTraco(p.mediana), 'mediana'], [tempoOuTraco(p.p90), '9 em 10 até'], [p.abertas, 'abertas']].map(([v, r]) => (
                  <div key={r}><div className="text-base font-extrabold whitespace-nowrap">{v}</div><div className="text-[11px] text-[#5b5e66]">{r}</div></div>
                ))}
              </div>
              {c && (
                <>
                  <div className="flex h-2.5 gap-0.5 rounded-full overflow-hidden">
                    <span className="bg-[#2E8B57]" style={{ flex: c.corroboradas }} />
                    <span className="bg-[#C0392B]" style={{ flex: c.contraditas }} />
                    <span className="bg-[#D9D5C9]" style={{ flex: c.naoVerificaveis }} />
                  </div>
                  <div className="text-[11px] text-[#44464d]">Conferências: {c.corroboradas} corroboradas · {c.contraditas} contraditas · {c.naoVerificaveis} não verificáveis</div>
                </>
              )}
            </Cartao>
          )
        })}
      </div>
    </>
  )
}
