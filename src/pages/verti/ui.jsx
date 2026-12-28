// Peças visuais do Painel Verti (tema claro, identidade VerticalParts).
import { ChevronDown } from 'lucide-react'
import { pedacos } from '../../lib/vertiRelatorios'

export const TINTA = '#16181D'

export function Cartao({ className = '', children }) {
  return <section className={`bg-white rounded-3xl p-5 ${className}`}>{children}</section>
}

const TONS = {
  amarelo: 'bg-brand text-[#16181D]',
  azul: 'bg-[#DCE8FB] text-[#163C78]',
  verde: 'bg-[#D9F0DF] text-[#14532d]',
  vermelho: 'bg-[#FBDCD9] text-[#8a1c14]',
  ambar: 'bg-[#FFF0C2] text-[#5c4800]',
  neutro: 'bg-[#EFEDE6] text-[#3b3e46]',
}

export function Selo({ tom = 'neutro', children }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold ${TONS[tom]}`}>{children}</span>
}

export const COBERTURA = {
  completa: { rotulo: 'Leitura completa', tom: 'neutro' },
  parcial: { rotulo: 'Leitura parcial', tom: 'ambar' },
  divergente: { rotulo: 'Fontes divergem', tom: 'ambar' },
  indisponivel: { rotulo: 'Sem coleta', tom: 'vermelho' },
}

export const LADO = {
  nos: { rotulo: 'Com a gente', tom: 'amarelo' },
  externo: { rotulo: 'Com o externo', tom: 'azul' },
  resolvido: { rotulo: 'Resolvido', tom: 'verde' },
}

const CORES_AVATAR = ['bg-[#16181D] text-brand', 'bg-brand text-[#16181D]', 'bg-[#2456A6] text-white', 'bg-[#1F6B52] text-white']

export const iniciais = (nome) => (nome ? nome.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(x => x[0]).slice(0, 2).join('') : '?')

export function Avatar({ nome, className = 'w-9 h-9' }) {
  const cor = nome ? CORES_AVATAR[(nome.charCodeAt(0) + nome.length) % CORES_AVATAR.length] : 'bg-[#EFEDE6] text-[#44464d]'
  return <span className={`flex-none inline-flex items-center justify-center rounded-full text-[11px] font-extrabold ${cor} ${className}`}>{iniciais(nome)}</span>
}

export function Sigla({ grupo, ativo }) {
  return (
    <span className={`flex-none inline-flex items-center justify-center w-11 h-11 rounded-2xl text-lg font-extrabold ${ativo ? 'bg-[#16181D] text-brand' : 'bg-[#EFEDE6] text-[#16181D]'}`}>
      {grupo.sigla}
    </span>
  )
}

export const BOTAO = 'min-h-[44px] rounded-full px-5 text-[13px] font-bold transition-shadow hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7a5f00]'
export const BOTAO_ESCURO = `${BOTAO} bg-[#16181D] text-white`
export const BOTAO_CLARO = `${BOTAO} bg-white text-[#16181D] border-2 border-[#E6E3DA]`
export const BOTAO_MARCA = `${BOTAO} bg-brand text-[#16181D]`

export const dias = (n) => (n === 1 ? '1 dia' : `${n} dias`)

export function Texto({ children }) {
  return pedacos(children).map((p, i) =>
    p.tipo === 'negrito' ? <strong key={i} className="font-extrabold">{p.texto}</strong>
      : p.tipo === 'pessoa' ? <span key={i} className="font-bold text-[#163C78]">{p.texto}</span>
        : p.tipo === 'link' ? <a key={i} href={p.texto} target="_blank" rel="noreferrer" className="font-bold underline">abrir no HUB</a>
          : p.tipo === 'italico' ? <em key={i}>{p.texto}</em>
            : <span key={i}>{p.texto}</span>)
}

export const Corrido = ({ children }) => <p className="whitespace-pre-line break-words"><Texto>{children}</Texto></p>

export function Escolha({ id, rotulo, valor, mudar, todos, opcoes }) {
  return (
    <label htmlFor={id} className="flex-[1_1_220px] max-w-[340px] flex flex-col gap-1 text-[11px] font-bold text-[#5b5e66]">
      {rotulo}
      <select id={id} value={valor} onChange={e => mudar(e.target.value)}
        className="min-h-[44px] w-full rounded-xl border border-[#D9D5C9] bg-white px-3 text-[13px] font-semibold text-[#16181D]">
        {todos && <option value="">{todos}</option>}
        {opcoes.map(o => <option key={o.id} value={o.id}>{o.nome}{o.n === undefined ? '' : ` (${o.n})`}</option>)}
      </select>
    </label>
  )
}

export function Dobra({ titulo, children }) {
  return (
    <details className="group rounded-2xl bg-[#F4F3EF]">
      <summary className="flex items-center justify-between gap-2 min-h-[44px] px-4 cursor-pointer text-xs font-bold list-none [&::-webkit-details-marker]:hidden">
        {titulo}<ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 text-[13px] leading-relaxed">{children}</div>
    </details>
  )
}

export function Numeros({ lista }) {
  return (
    <section className="bg-brand rounded-3xl p-5 flex flex-wrap gap-3">
      {lista.map(([nome, n]) => (
        <div key={nome} className="flex-[1_1_120px]">
          <div className="text-4xl font-extrabold leading-tight">{n}</div>
          <div className="text-xs font-bold">{nome}</div>
        </div>
      ))}
    </section>
  )
}

export function Filtros({ opcoes, atual, escolher }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map(f => (
        <button key={f.id} onClick={() => escolher(f.id)} aria-pressed={f.id === atual}
          className={`min-h-[44px] rounded-full px-4 text-[13px] font-bold ${f.id === atual ? 'bg-[#16181D] text-white' : 'bg-white border border-[#E6E3DA]'}`}>
          {f.nome} {f.n}
        </button>
      ))}
    </div>
  )
}

// Prazo da cobrança: [cor do selo, texto]
export const seloDoPrazo = (c) =>
  c.quando === 'vencido' ? ['vermelho', `venceu há ${dias(c.atraso)}`]
    : c.quando === 'hoje' ? ['amarelo', 'vence hoje']
      : c.quando === 'a_vencer' ? ['neutro', `até ${c.prazo}`] : ['neutro', c.prazo || 'sem data']
