// O que sai do HUB para a tela passa por aqui. As conversas trazem CPF, RG, CNH, placa, telefone e
// e-mail de motoristas, ajudantes e contatos de fora. Nada disso serve ao Painel Verti, então é
// trocado ANTES de sair do servidor, e não escondido na tela.

export type Contatos = Record<string, string> // 8 últimos dígitos do telefone -> nome

type Mensagem = {
  em: string; autor: string | null; verti: boolean; tipo: string | null; texto: string | null; extra: string | null
}

const final = (n: string) => n.replace(/\D/g, '').slice(-8)
const TELEFONE = /(?:\+\s?55[\s-]?|\b55)?(?:\(\s?\d{2}\s?\)|\b\d{2})[\s-]?9?\d{4}[\s-]\d{4}\b|\+?\b55\d{10,11}\b|\b\d{2}9\d{8}\b/g
const REGISTRO_PESSOAL = /\b(?:CPF|RG|CNH)\b|[\w.+-]+@[\w-]+\.[a-z]{2,}/i

// Ficha que o ajudante responde para entrar na obra: traz respostas de saúde e o endereço de casa.
const FICHA_PESSOAL = /question[áa]rio de seguran[çc]a/i

export function limparTexto(texto: string | null, contatos: Contatos = {}): string | null {
  if (!texto) return texto
  if (FICHA_PESSOAL.test(texto)) return '[ficha pessoal de ajudante oculta]'
  let t = texto.replace(/[\u2066-\u2069\u200e\u200f]/g, '')

  // Cartão de contato: fica o nome; telefone e foto saem.
  t = t.replace(/BEGIN:VCARD[\s\S]*?(?:END:VCARD|$)/gi, (cartao) => limparTexto(/^FN:(.+)$/m.exec(cartao)?.[1]?.trim() ?? 'sem nome', contatos)!)

  // Endereço só é tratado como pessoal quando vem junto de documento ou e-mail; o da obra continua.
  if (REGISTRO_PESSOAL.test(t)) t = t.replace(/^(\s*(?:cep|endere[çc]o|contato|telefone|celular)\b\s*:?).*$/gim, '$1 [oculto]')
  if (/placa/i.test(t)) t = t.replace(/\b[A-Z]{3}[-\s]?\d[A-Z\d]\d{2}\b/gi, '[placa oculta]')

  return t
    .replace(/@(\d{8,})/g, (_, n) => `@${contatos[final(n)] ?? 'contato sem nome'}`)
    .replace(/\b\d{3}\.\d{3}\.\d{3}\s?-\s?\d{2}\b/g, '[CPF oculto]')
    .replace(/\b(CPF|RG|CNH)\b([^\S\n]*(?:n[º°o.]*)?[^\S\n]*[:.\-–]?[^\S\n]*)(?=[\dx.\-/ ]*\d)[\dx][\dx.\-/ ]{3,}[\dx]/gi, '$1$2[oculto]')
    .replace(TELEFONE, '[telefone oculto]')
    // 10 ou 11 dígitos soltos: CPF, CNH ou telefone escrito sem pontuação
    .replace(/(?<![\w.,\-/%=])\d{10,11}(?![\w%]|[.,\-/]\d)/g, '[número oculto]')
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[e-mail oculto]')
}

// Quem não está salvo aparece no WhatsApp com o número no lugar do nome. Vira "Contato sem nome 1",
// "2"..., para dar para distinguir quem fala sem mostrar o telefone.
export function nomeadorDeAutores(contatos: Contatos = {}) {
  const semNome = new Map<string, string>()
  return (autor: string | null) => {
    const nome = (autor ?? '').trim()
    if (nome === 'Você') return 'Quem exportou a conversa'
    if (nome && (nome.match(/\d/g) ?? []).length < 8) return nome
    const chave = final(nome)
    if (contatos[chave]) return contatos[chave]
    if (!semNome.has(chave)) semNome.set(chave, `Contato sem nome ${semNome.size + 1}`)
    return semNome.get(chave)!
  }
}

export function limparMensagens(mensagens: Mensagem[] | null, contatos: Contatos = {}) {
  const nomear = nomeadorDeAutores(contatos)
  return (mensagens ?? []).map((m) => ({
    ...m, autor: m.verti ? 'Verti' : nomear(m.autor), texto: limparTexto(m.texto, contatos), extra: limparTexto(m.extra, contatos),
  }))
}

// deno-lint-ignore no-explicit-any
export function limparGrupos(grupos: any[] | null, contatos: Contatos = {}) {
  const textos = (o: Record<string, unknown> | null, campos: string[]) =>
    o && { ...o, ...Object.fromEntries(campos.map((c) => [c, limparTexto((o[c] as string) ?? null, contatos)])) }
  const cobrancas = (lista: unknown) => Array.isArray(lista) ? lista.map((c) => textos(c, ['o_que', 'resposta'])) : lista ?? null
  return (grupos ?? []).map((g) => {
    const nomear = nomeadorDeAutores(contatos)
    return {
      ...g,
      autores: [...new Set((g.autores ?? []).map(nomear))],
      pessoas: g.pessoas?.map(nomear) ?? null,
      rascunho: g.rascunho && {
        ...textos(g.rascunho, ['texto', 'texto_postado', 'observacoes', 'nota_conferencia']), compromissos: cobrancas(g.rascunho.compromissos),
      },
      agenda: cobrancas(g.agenda),
      postado: textos(g.postado, ['texto']),
      acompanhamento: textos(g.acompanhamento, ['texto', 'texto_postado']),
    }
  })
}
