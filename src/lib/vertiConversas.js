// Regras puras de "Aguardando resposta" e "Conversas" (/verti). As cobranças vêm prontas de
// vertiRelatorios.js, para as telas mostrarem sempre o mesmo número.
import { hojeEmSaoPaulo, semAcento } from './vertiRelatorios.js'

const HORA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })

// ---- Aguardando resposta
export const nomesDoResponsavel = (responsavel) => (responsavel ?? '').split('/').map(n => n.trim()).filter(Boolean)

// Quem espera há mais tempo vem primeiro; no empate, o prazo vencido há mais tempo.
export const montarFila = (obras) =>
  obras.flatMap(o => o.compromissos.map((c, i) => ({ ...c, id: `${o.id}-${c.n ?? `s${i}`}`, obraId: o.id, obra: o.nome })))
    .sort((a, b) => (b.espera ?? -1) - (a.espera ?? -1) || (b.atraso ?? -Infinity) - (a.atraso ?? -Infinity) || a.obra.localeCompare(b.obra, 'pt-BR'))

export const PRAZOS = [
  { id: 'todas', nome: 'Todas', passa: () => true },
  { id: 'vencido', nome: 'Prazo vencido', passa: c => c.quando === 'vencido' },
  { id: 'hoje', nome: 'Vence hoje', passa: c => c.quando === 'hoje' },
  { id: 'a_vencer', nome: 'A vencer', passa: c => c.quando === 'a_vencer' },
  { id: 'sem_data', nome: 'Sem data', passa: c => c.quando === 'sem_data' },
]

export const SEM_RESPONSAVEL = 'Sem responsável'

export function filtrarFila(fila, { pessoa = '', obra = '' } = {}) {
  return fila.filter(c => (!obra || c.obraId === obra) &&
    (!pessoa || (pessoa === SEM_RESPONSAVEL ? !c.responsavel : nomesDoResponsavel(c.responsavel).includes(pessoa))))
}

// Opções de filtro em ordem alfabética: a tela não é um ranking de pessoas.
export function pessoasDaFila(fila) {
  const conta = new Map()
  fila.forEach(c => (c.responsavel ? nomesDoResponsavel(c.responsavel) : [SEM_RESPONSAVEL])
    .forEach(nome => conta.set(nome, (conta.get(nome) ?? 0) + 1)))
  return [...conta].map(([nome, n]) => ({ nome, n })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

// ---- Conversas. O WhatsApp exportado e a cópia automática escrevem a mídia de jeitos diferentes.
const POR_EXTENSAO = { jpg: 'imagem', jpeg: 'imagem', png: 'imagem', webp: 'imagem', mp4: 'vídeo', mov: 'vídeo', opus: 'áudio', ogg: 'áudio', m4a: 'áudio', mp3: 'áudio', vcf: 'contato' }
const NOME_AUTOMATICO = /^(IMG|VID|PTT|AUD|STK|DOC)-\d+/

function lerArquivo(arquivo) {
  const extensao = /\.(\w{2,5})$/.exec(arquivo)?.[1]?.toLowerCase()
  const midia = POR_EXTENSAO[extensao] ?? 'documento'
  return { midia, arquivo: NOME_AUTOMATICO.test(arquivo) ? null : midia === 'contato' ? arquivo.slice(0, -4) : arquivo }
}

function lerMidia(texto) {
  let m
  if ((m = /^<(imagem|vídeo|áudio|documento|mensagem de voz|figurinha) (?:ocultad|omitid)[ao]>\s*/i.exec(texto)))
    return { midia: m[1].toLowerCase() === 'mensagem de voz' ? 'áudio' : m[1].toLowerCase(), arquivo: null, resto: texto.slice(m[0].length) }
  if ((m = /^([^\n]+\.\w{2,5}) \(arquivo anexado\)\s*/.exec(texto))) return { ...lerArquivo(m[1]), resto: texto.slice(m[0].length) }
  if ((m = /^<Mídia oculta>\s*/.exec(texto))) {
    const [linha, ...resto] = texto.slice(m[0].length).split('\n')
    return /\.\w{2,5}$/.test(linha.trim()) ? { ...lerArquivo(linha.trim()), resto: resto.join('\n') }
      : { midia: 'mídia', arquivo: null, resto: [linha, ...resto].join('\n') }
  }
  if ((m = /^\[(imagem|vídeo|áudio não transcrito|áudio|documento|figurinha|imageMessage|contactsArrayMessage)\]\s*/.exec(texto))) {
    const midia = { imageMessage: 'imagem', contactsArrayMessage: 'contato', 'áudio não transcrito': 'áudio' }[m[1]] ?? m[1]
    const resto = texto.slice(m[0].length)
    return midia === 'documento' ? { midia, arquivo: resto.trim() || null, resto: '' } : { midia, arquivo: null, resto }
  }
  if ((m = /^<Mensagem de [\w-]+>\s*/.exec(texto))) return { midia: 'mensagem sem texto', arquivo: null, resto: texto.slice(m[0].length) }
  return { midia: null, arquivo: null, resto: texto }
}

export function lerMensagem(m) {
  const quando = new Date(m.em)
  const encaminhada = /^\[Encaminhada\]\s*/.exec(m.texto ?? '')
  const { midia, arquivo, resto } = lerMidia((m.texto ?? '').slice(encaminhada?.[0].length ?? 0))
  return {
    dia: hojeEmSaoPaulo(quando), hora: HORA.format(quando), autor: m.autor || 'Sem nome', verti: Boolean(m.verti),
    encaminhada: Boolean(encaminhada), midia, arquivo, texto: resto.trim(), vezes: 1,
    transcricao: m.extra?.replace(/^\s*(?:Transcrição do áudio|Texto do documento[^\n]*?):\s*/, '').trim() || null,
  }
}

const soMidia = (m) => m.midia && !m.arquivo && !m.texto && !m.transcricao

// Uma lista de dias. Fotos seguidas da mesma pessoa viram um balão só ("12 imagens").
export function montarDias(mensagens, busca = '') {
  // Procura no começo das palavras: "ART" não pode achar todo mundo que se chama "... VerticalParts".
  const alvo = semAcento(busca.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regra = alvo && new RegExp(`(?<![\\p{L}\\p{N}])${alvo}`, 'u')
  const dias = []
  for (const bruta of mensagens ?? []) {
    const m = lerMensagem(bruta)
    if (regra && !regra.test(semAcento([m.autor, m.texto, m.arquivo, m.transcricao].join(' ')))) continue
    let dia = dias.at(-1)
    if (dia?.dia !== m.dia) dias.push(dia = { dia: m.dia, mensagens: [] })
    const anterior = dia.mensagens.at(-1)
    if (anterior && soMidia(m) && soMidia(anterior) && anterior.midia === m.midia && anterior.autor === m.autor) anterior.vezes += 1
    else dia.mensagens.push(m)
  }
  return dias
}

const PLURAL = { imagem: 'imagens', vídeo: 'vídeos', áudio: 'áudios', documento: 'documentos', contato: 'contatos', figurinha: 'figurinhas', mídia: 'mídias', 'mensagem sem texto': 'mensagens sem texto' }
export const rotuloDaMidia = ({ midia, vezes }) => (vezes > 1 ? `${vezes} ${PLURAL[midia]}` : midia)
