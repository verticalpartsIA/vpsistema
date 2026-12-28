import { useEffect, useState } from 'react'
import { ArrowLeft, Clock, HardHat, LayoutDashboard, MessageCircle, ShieldCheck, UserRound, Users } from 'lucide-react'
import { ROUTES, navigate, subrota } from '../lib/router'
import { GRUPOS, PEDIDOS, PESSOA_DEMO, RESPOSTAS, TIPOS } from '../lib/vertiDados'
import { abertos, aplicarEncerramentos, visaoDoPerfil } from '../lib/vertiMetricas'
import Resumo from './verti/Resumo'
import VisaoGeral from './verti/VisaoGeral'
import Pendencias from './verti/Pendencias'
import Conversas from './verti/Conversas'
import Verificacao from './verti/Verificacao'
import Equipe from './verti/Equipe'
import Grupos from './verti/Grupos'

// Painel Verti (/verti). "Resumo das obras" lê os relatórios reais dos grupos (specs/004-resumo-das-obras);
// as outras telas seguem só com dados fictícios (specs/003-painel-verti).
const RESUMO = { slug: 'resumo', nome: 'Resumo das obras', sub: 'O último relatório de cada grupo, em uma tela só', icone: HardHat }
const TELAS = [
  { slug: 'visao-geral', nome: 'Visão geral', sub: 'O que precisa de atenção agora', icone: LayoutDashboard, abas: true },
  { slug: 'pendencias', nome: 'Aguardando resposta', sub: 'Quem está esperando há mais tempo vem primeiro', icone: Clock, abas: true },
  { slug: 'conversas', nome: 'Conversas', sub: 'O pedido, a resposta e o que falta', icone: MessageCircle, abas: true },
  { slug: 'verificacao', nome: 'Verificação', sub: 'O que foi dito contra o que consta. Julga a informação, não a pessoa', icone: ShieldCheck },
  { slug: 'equipe', nome: 'Equipe', sub: 'Quem responde e em quanto tempo, sem ranking', icone: UserRound, abas: true },
  { slug: 'grupos', nome: 'Grupos', sub: 'Quem participa e quem responde', icone: Users, abas: true },
]

// Endereço: /verti/<tela>/<tipo> e, nas conversas, /verti/conversas/<grupo>
function lerEndereco() {
  const [slug, resto] = subrota(ROUTES.verti)
  const atual = slug === 'indicadores' ? 'equipe' : slug // endereço antigo
  const tela = TELAS.find(t => t.slug === atual) || RESUMO
  const grupo = tela.slug === 'conversas' ? GRUPOS.find(g => g.id === resto) : null
  const tipo = grupo?.tipo || (TIPOS.some(t => t.id === resto) ? resto : 'obras')
  return { tela, tipo, grupoId: grupo?.id || null }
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

export default function Verti({ onBack }) {
  const { tela, tipo, grupoId } = useEndereco()
  const demo = tela !== RESUMO
  const [perfil, setPerfil] = useState('diretoria')
  const [encerrados, setEncerrados] = useState({})
  const [revisoes, setRevisoes] = useState({})

  const visao = visaoDoPerfil(GRUPOS, aplicarEncerramentos(PEDIDOS, encerrados), perfil, PESSOA_DEMO)
  const negado = tela.abas && perfil === 'colaborador' && tipo !== 'obras'
  const tipoAtual = perfil === 'lider' ? 'obras' : tipo
  const grupos = visao.grupos.filter(g => g.tipo === tipoAtual)
  const ids = new Set(grupos.map(g => g.id))
  const pedidos = visao.pedidos.filter(p => ids.has(p.grupo))

  const ir = (slug, resto = tipoAtual) => navigate(`${ROUTES.verti}/${slug}/${resto}`)
  const abrirConversa = (id) => ir('conversas', id)
  const respostas = RESPOSTAS.filter(r => ids.has(r.grupo) && (perfil !== 'colaborador' || r.pessoa === PESSOA_DEMO))
  const props = { grupos, pedidos, respostas, abrirConversa }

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
          <button onClick={() => navigate(ROUTES.verti)} aria-current={demo ? undefined : 'page'}
            className={`flex-[1_1_150px] min-h-[46px] flex items-center gap-2.5 rounded-2xl px-3.5 text-[13px] font-bold ${demo ? 'text-[#3b3e46] hover:bg-[#F4F3EF]' : 'bg-[#16181D] text-white'}`}>
            <HardHat className="w-[18px] h-[18px]" /><span className="flex-1 text-left">{RESUMO.nome}</span>
          </button>
          <p className="basis-full px-3.5 pt-3 pb-1 text-[11px] font-bold text-[#5b5e66]">Demonstração, com dados fictícios</p>
          {TELAS.map(t => {
            const ativa = t.slug === tela.slug
            const Icone = t.icone
            const selo = t.slug === 'pendencias' ? abertos(pedidos).length : t.slug === 'equipe' ? 'exemplo' : null
            return (
              <button key={t.slug} onClick={() => ir(t.slug)} aria-current={ativa ? 'page' : undefined}
                className={`flex-[1_1_150px] min-h-[46px] flex items-center gap-2.5 rounded-2xl px-3.5 text-[13px] font-bold ${ativa ? 'bg-[#16181D] text-white' : 'text-[#3b3e46] hover:bg-[#F4F3EF]'}`}>
                <Icone className="w-[18px] h-[18px]" />
                <span className="flex-1 text-left">{t.nome}</span>
                {selo !== null && <span className={`rounded-full px-2.5 py-0.5 text-[11px] text-[#16181D] ${ativa ? 'bg-brand' : 'bg-[#EFEDE6]'}`}>{selo}</span>}
              </button>
            )
          })}
        </nav>
        {demo && <div className="rounded-2xl bg-[#F4F3EF] p-3 flex flex-col gap-1.5">
          <label htmlFor="verti-perfil" className="text-[11px] font-bold text-[#5b5e66]">Pré-visualizar como</label>
          <select id="verti-perfil" value={perfil} onChange={e => setPerfil(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-[#D9D5C9] bg-white px-2 text-[13px] font-semibold">
            <option value="diretoria">Diretoria</option>
            <option value="lider">Líder de Obras</option>
            <option value="colaborador">Colaborador</option>
          </select>
          <p className="text-[11px] leading-relaxed text-[#5b5e66]">Demonstração: todos os grupos, pedidos, pessoas e tempos são fictícios.</p>
        </div>}
      </aside>

      <main className="flex-[999_1_560px] min-w-0 p-6 flex flex-col gap-5">
        <div className="flex flex-wrap justify-between items-center gap-3.5">
          <div>
            <h1 className="text-[28px] font-extrabold tracking-tight">{tela.nome}</h1>
            <p className="text-[13px] text-[#5b5e66]">{tela.sub}</p>
          </div>
          {tela.abas && perfil !== 'lider' && (
            <div className="flex gap-1 bg-white border border-[#E6E3DA] rounded-full p-1">
              {TIPOS.map(t => (
                <button key={t.id} onClick={() => ir(tela.slug, t.id)} aria-pressed={t.id === tipo}
                  className={`min-h-[40px] rounded-full px-4 text-[13px] font-bold ${t.id === tipo ? 'bg-brand' : 'text-[#5b5e66]'}`}>{t.nome}</button>
              ))}
            </div>
          )}
        </div>

        {demo && <div className="text-[13px] font-semibold bg-[#FFF4C2] rounded-2xl px-4 py-3">Esta tela é uma demonstração: os dados abaixo são inventados.</div>}

        {!demo ? <Resumo /> : negado ? (
          <div className="bg-white rounded-3xl p-6 text-sm">Você não tem acesso a estes grupos. O acesso é dado por grupo e por finalidade.</div>
        ) : (
          <>
            {tela.abas && tipoAtual === 'fornecedores' && (
              <div className="text-[13px] bg-[#FFF4C2] rounded-2xl px-4 py-3">Grupo com gente de fora precisa de autorização própria e de aviso ao fornecedor antes de qualquer leitura.</div>
            )}
            {tela.slug === 'visao-geral' && <VisaoGeral {...props} />}
            {tela.slug === 'pendencias' && <Pendencias {...props} />}
            {tela.slug === 'conversas' && (
              <Conversas {...props} grupoId={grupoId} podeEncerrar={perfil !== 'colaborador'}
                encerrar={(id, sim) => setEncerrados(e => ({ ...e, [id]: sim }))} />
            )}
            {tela.slug === 'verificacao' && (
              <Verificacao grupos={visao.grupos} pedidos={visao.pedidos} podeRevisar={perfil !== 'colaborador'} revisoes={revisoes}
                revisar={(id, texto) => setRevisoes(r => ({ ...r, [id]: texto }))} />
            )}
            {tela.slug === 'equipe' && <Equipe {...props} />}
            {tela.slug === 'grupos' && <Grupos {...props} />}
          </>
        )}
      </main>
    </div>
  )
}
