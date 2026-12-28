import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, CalendarDays, Clock, FileText, HardHat, MessageCircle, RefreshCw, Users } from 'lucide-react'
import { ROUTES, navigate, subrota } from '../lib/router'
import { buscarRelatorios } from '../lib/vertiApi'
import { montarPainel } from '../lib/vertiRelatorios'
import { BOTAO_CLARO, BOTAO_ESCURO, Cartao } from './verti/ui'
import Resumo from './verti/Resumo'
import Relatorios from './verti/Relatorios'
import Calendario from './verti/Calendario'
import Pendencias from './verti/Pendencias'
import Conversas from './verti/Conversas'
import Grupos from './verti/Grupos'

// Painel Verti (/verti): só dado real, lido do VP HUB (specs/004 a specs/006). "Visão geral",
// "Verificação" e "Equipe" seguem em src/pages/verti com dados fictícios, fora do menu e sem rota,
// até terem dado real (decisão de 28/12/2026).
const TELAS = [
  { slug: 'resumo', nome: 'Resumo das obras', sub: 'O último relatório de cada grupo, em uma tela só', icone: HardHat, Tela: Resumo },
  { slug: 'relatorios', nome: 'Relatórios por obra', sub: 'A situação de uma obra e os relatórios dela, dia a dia', icone: FileText, Tela: Relatorios },
  { slug: 'calendario', nome: 'Calendário', sub: 'O que já aconteceu, o que é para hoje e o que vem pela frente', icone: CalendarDays, Tela: Calendario },
  { slug: 'pendencias', nome: 'Aguardando resposta', sub: 'As cobranças abertas de todas as obras. Quem espera há mais tempo vem primeiro', icone: Clock, Tela: Pendencias },
  { slug: 'conversas', nome: 'Conversas', sub: 'As mensagens de cada grupo, com as cobranças ao lado', icone: MessageCircle, Tela: Conversas },
  { slug: 'grupos', nome: 'Grupos', sub: 'Quem participa, quem cuida da obra e quais grupos estão parados', icone: Users, Tela: Grupos },
]

// Endereço: /verti/<tela>/<id do grupo> e, nos relatórios, também o dia: /verti/relatorios/<id>/2026-01-31
function lerEndereco() {
  const [slug, obraId, dia] = subrota(ROUTES.verti)
  return { tela: TELAS.find(t => t.slug === slug) || TELAS[0], obraId: obraId || null, dia: dia || null }
}

function useEndereco() {
  const [estado, setEstado] = useState(lerEndereco)
  useEffect(() => {
    const sync = () => setEstado(lerEndereco())
    window.addEventListener('popstate', sync)
    window.addEventListener('vp:navigate', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('vp:navigate', sync)
    }
  }, [])
  return estado
}

// Uma leitura só alimenta todas as telas, para os números baterem entre elas.
function usePainel() {
  const [painel, setPainel] = useState(null)
  const [erro, setErro] = useState(null)
  const [carregando, setCarregando] = useState(true)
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

  return { painel, erro, carregando, carregar }
}

const horario = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export default function Verti({ onBack }) {
  const { tela, obraId, dia } = useEndereco()
  const { painel, erro, carregando, carregar } = usePainel()
  const { Tela } = tela
  const ir = (...partes) => navigate([ROUTES.verti, ...partes.filter(Boolean)].join('/'))
  const abertas = painel?.obras.reduce((t, o) => t + o.compromissos.length, 0)

  return (
    <div className="min-h-screen flex flex-wrap bg-[#F4F3EF] text-[#16181D] tabular-nums">
      <aside className="flex-[1_1_232px] max-w-full md:max-w-[260px] bg-white border-r border-[#E6E3DA] px-3.5 py-5 flex flex-col gap-5">
        <div className="px-2 flex flex-col gap-2.5">
          <img src="/logo-color.png" alt="VerticalParts" className="w-40" />
          <div className="flex items-center gap-2"><span className="w-5 h-1 rounded bg-brand" /><span className="text-[13px] font-extrabold">Painel Verti</span></div>
          <button onClick={onBack} className="flex items-center gap-1.5 text-xs font-semibold text-[#5b5e66] hover:text-[#16181D]">
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao portal
          </button>
        </div>
        <nav aria-label="Telas do Painel Verti" className="flex flex-wrap gap-1">
          {TELAS.map(t => {
            const ativa = t === tela
            const Icone = t.icone
            return (
              <button key={t.slug} onClick={() => navigate(`${ROUTES.verti}/${t.slug}`)} aria-current={ativa ? 'page' : undefined}
                className={`flex-[1_1_150px] min-h-[46px] flex items-center gap-2.5 rounded-2xl px-3.5 text-[13px] font-bold ${ativa ? 'bg-[#16181D] text-white' : 'text-[#3b3e46] hover:bg-[#F4F3EF]'}`}>
                <Icone className="w-[18px] h-[18px]" />
                <span className="flex-1 text-left">{t.nome}</span>
                {t.slug === 'pendencias' && abertas > 0 && <span className={`rounded-full px-2.5 py-0.5 text-[11px] text-[#16181D] ${ativa ? 'bg-brand' : 'bg-[#EFEDE6]'}`}>{abertas}</span>}
              </button>
            )
          })}
        </nav>
      </aside>

      <main className="flex-[999_1_560px] min-w-0 p-6 flex flex-col gap-5">
        <div className="flex flex-wrap justify-between items-center gap-3.5">
          <div>
            <h1 className="text-[28px] font-extrabold tracking-tight">{tela.nome}</h1>
            <p className="text-[13px] text-[#5b5e66]">{tela.sub}</p>
          </div>
          {painel && (
            <div className="flex items-center gap-3">
              {painel.geradoEm && <span className="text-[11px] text-[#5b5e66]">Lido em {horario(painel.geradoEm)}</span>}
              <button className={`${BOTAO_CLARO} flex items-center gap-2`} onClick={carregar} disabled={carregando}>
                <RefreshCw className={`w-4 h-4 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
              </button>
            </div>
          )}
        </div>

        {painel ? (
          <>
            {erro && <p role="alert" className="text-[13px] font-semibold bg-[#FBDCD9] text-[#8a1c14] rounded-2xl px-4 py-3">{erro} Abaixo está o que foi lido antes.</p>}
            <Tela painel={painel} obraId={obraId} dia={dia} ir={ir} abrirConversa={id => ir('conversas', id)} />
          </>
        ) : (
          <Cartao className="flex flex-col items-start gap-3">
            <p role="status" className="text-sm font-semibold">{carregando ? 'Buscando os dados das obras…' : erro}</p>
            {!carregando && <button className={BOTAO_ESCURO} onClick={carregar}>Tentar de novo</button>}
          </Cartao>
        )}
      </main>
    </div>
  )
}
