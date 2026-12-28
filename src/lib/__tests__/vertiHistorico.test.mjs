// Rodar: node --test src/lib/__tests__/vertiHistorico.test.mjs
// O repositório é público: todos os nomes, obras e textos daqui são inventados.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blocosDoDiario, montarHistorico } from '../vertiHistorico.js'

test('um item por dia, do mais recente ao mais antigo, e o postado vale mais que o rascunho', () => {
  const h = montarHistorico({
    postados: [{ data_ref: '2026-06-08', texto: '<!-- arquivo -->\nPostado 08' }, { data_ref: '2026-06-09', texto: 'Postado 09' }],
    rascunhos: [
      { data_ref: '2026-06-09', autor: 'duet', texto: 'Rascunho 09', texto_postado: null, observacoes: 'nota', nota_conferencia: null },
      { data_ref: '2026-06-10', autor: 'duet', texto: 'Rascunho 10', texto_postado: null },
      { data_ref: '2026-06-10', autor: 'duet-acompanhamento', texto: 'Diário', texto_postado: 'Diário postado' },
    ],
  })
  assert.deepEqual(h.map(d => [d.data, d.relatorio.texto, d.relatorio.foiPostado]), [['2026-06-10', 'Rascunho 10', false], ['2026-06-09', 'Postado 09', true], ['2026-06-08', 'Postado 08', true]])
  assert.deepEqual(h[0].acompanhamento, { texto: 'Diário postado', foiPostado: true })
  assert.deepEqual(h[1].notas, ['nota'])
})

test('dia só com acompanhamento não inventa relatório, e obra sem nada fica vazia', () => {
  const [d] = montarHistorico({ rascunhos: [{ data_ref: '2026-06-10', autor: 'duet-acompanhamento', texto: 'Diário' }] })
  assert.equal(d.relatorio, null)
  assert.deepEqual(montarHistorico({ postados: [], rascunhos: [] }), [])
})

test('diário em Markdown vira títulos, listas, tabelas e texto', () => {
  assert.deepEqual(blocosDoDiario('# Obra\n_Atualizado hoje_\n\n- **Um**\n- Dois\n\n| A | B |\n|---|---|\n| 1 |  |\nFim'), [
    { tipo: 'titulo', texto: 'Obra' }, { tipo: 'texto', texto: 'Atualizado hoje' }, { tipo: 'lista', itens: ['*Um*', 'Dois'] },
    { tipo: 'tabela', cabecalho: ['A', 'B'], linhas: [['1', '']] }, { tipo: 'texto', texto: 'Fim' },
  ])
})
