// Regras puras de "Relatórios por obra" (/verti/relatorios).
import { escolherRelatorio } from './vertiRelatorios.js'

const semComentario = (t) => (t ?? '').replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim()

// Um item por dia, do mais recente ao mais antigo. No mesmo dia vale o que foi postado no grupo,
// pela mesma regra do Resumo das obras; o acompanhamento do HUB do dia vem junto.
export function montarHistorico(resposta) {
  const dias = new Map()
  const doDia = (data) => dias.get(data) ?? dias.set(data, {}).get(data)
  for (const p of resposta?.postados ?? []) doDia(p.data_ref).postado = p
  for (const r of resposta?.rascunhos ?? []) doDia(r.data_ref)[r.autor === 'duet' ? 'rascunho' : 'acompanhamento'] = r
  return [...dias].sort(([a], [b]) => b.localeCompare(a)).map(([data, d]) => {
    const relatorio = escolherRelatorio(d)
    return {
      data,
      relatorio: relatorio && { texto: semComentario(relatorio.texto), foiPostado: relatorio.foiPostado },
      acompanhamento: d.acompanhamento ? { texto: semComentario(d.acompanhamento.texto_postado || d.acompanhamento.texto), foiPostado: Boolean(d.acompanhamento.texto_postado) } : null,
      notas: [d.rascunho?.nota_conferencia, d.rascunho?.observacoes].filter(Boolean),
    }
  })
}

const celulas = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())

// O diário da obra vem em Markdown simples: títulos, listas, tabelas e parágrafos.
export function blocosDoDiario(texto) {
  const blocos = []
  for (const bruta of (texto ?? '').split('\n')) {
    const linha = bruta.replace(/\*\*/g, '*').trimEnd()
    const ultimo = blocos.at(-1)
    const titulo = /^#{1,6}\s+(.*)$/.exec(linha)
    const item = /^\s*[-•]\s+(.*)$/.exec(linha)
    if (!linha.trim()) blocos.push({ tipo: 'fim' })
    else if (titulo) blocos.push({ tipo: 'titulo', texto: titulo[1] })
    else if (linha.trim().startsWith('|')) {
      if (/^[\s|:-]+$/.test(linha)) continue // a régua entre o cabeçalho e as linhas
      if (ultimo?.tipo === 'tabela') ultimo.linhas.push(celulas(linha))
      else blocos.push({ tipo: 'tabela', cabecalho: celulas(linha), linhas: [] })
    } else if (item) {
      if (ultimo?.tipo === 'lista') ultimo.itens.push(item[1])
      else blocos.push({ tipo: 'lista', itens: [item[1]] })
    } else {
      const solto = linha.trim().replace(/^_(.*)_$/, '$1')
      if (ultimo?.tipo === 'texto') ultimo.texto += `\n${solto}`
      else blocos.push({ tipo: 'texto', texto: solto })
    }
  }
  return blocos.filter(b => b.tipo !== 'fim')
}
