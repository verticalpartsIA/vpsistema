// Rodar: node --test src/lib/__tests__/vertiConversas.test.mjs
// O repositório é público: todos os nomes, obras e textos daqui são inventados.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PRAZOS, SEM_RESPONSAVEL, filtrarFila, lerMensagem, montarDias, montarFila, pessoasDaFila, rotuloDaMidia } from '../vertiConversas.js'

const c = (n, espera, atraso, responsavel, quando = 'vencido') => ({ n, espera, atraso, responsavel, quando, oQue: `item ${n}` })
const OBRAS = [
  { id: 'a', nome: 'Torre', compromissos: [c(1, 2, 1, 'Ana'), c(2, null, null, null, 'sem_data')] },
  { id: 'b', nome: 'Galpão', compromissos: [c(1, 7, 3, 'Bruno / Ana'), c(3, 7, 50, 'Bruno')] },
]

test('fila junta todas as obras, com quem espera há mais tempo primeiro', () => {
  assert.deepEqual(montarFila(OBRAS).map(x => x.id), ['b-3', 'b-1', 'a-1', 'a-2'])
})

test('cobrança de duas pessoas aparece no filtro das duas', () => {
  const fila = montarFila(OBRAS)
  assert.deepEqual(pessoasDaFila(fila), [{ nome: 'Ana', n: 2 }, { nome: 'Bruno', n: 2 }, { nome: SEM_RESPONSAVEL, n: 1 }])
  assert.deepEqual(filtrarFila(fila, { pessoa: 'Ana' }).map(x => x.id), ['b-1', 'a-1'])
  assert.deepEqual(filtrarFila(fila, { pessoa: SEM_RESPONSAVEL }).map(x => x.id), ['a-2'])
  assert.deepEqual(filtrarFila(fila, { pessoa: 'Bruno', obra: 'a' }), [])
  assert.equal(PRAZOS.find(p => p.id === 'sem_data').passa(fila[3]), true)
})

const msg = (texto, resto = {}) => ({ em: '2026-06-10T14:05:00Z', autor: 'Ana', verti: false, texto, extra: null, ...resto })

test('mídia é reconhecida nos dois formatos, com a legenda', () => {
  const ler = (t) => { const { midia, arquivo, texto } = lerMensagem(msg(t)); return [midia, arquivo, texto] }
  assert.deepEqual(ler('IMG-20260610-WA0001.jpg (arquivo anexado)\nPoço limpo'), ['imagem', null, 'Poço limpo'])
  assert.deepEqual(ler('<imagem ocultada> Poço limpo'), ['imagem', null, 'Poço limpo'])
  assert.deepEqual(ler('[vídeo]'), ['vídeo', null, ''])
  assert.deepEqual(ler('<mensagem de voz omitida>'), ['áudio', null, ''])
  assert.deepEqual(ler('PTT-20260610-WA0001.opus (arquivo anexado)'), ['áudio', null, ''])
  assert.deepEqual(ler('<Mídia oculta>\nplanta.pdf'), ['documento', 'planta.pdf', ''])
  assert.deepEqual(ler('<Mídia oculta>'), ['mídia', null, ''])
  assert.deepEqual(ler('Guincho Modelo.vcf (arquivo anexado)'), ['contato', 'Guincho Modelo', ''])
  assert.deepEqual(ler('[documento] planta.pdf'), ['documento', 'planta.pdf', ''])
  assert.deepEqual(ler('Bom dia'), [null, null, 'Bom dia'])
})

test('encaminhada, hora de São Paulo e transcrição do áudio', () => {
  const m = lerMensagem(msg('[Encaminhada] [áudio não transcrito]', { em: '2026-06-11T01:30:00Z', extra: 'Transcrição do áudio: chega amanhã' }))
  assert.deepEqual([m.encaminhada, m.midia, m.texto, m.dia, m.hora, m.transcricao], [true, 'áudio', '', '2026-06-10', '22:30', 'chega amanhã'])
})

test('fotos seguidas da mesma pessoa viram um balão, sem juntar as que têm legenda', () => {
  const foto = msg('<imagem ocultada>')
  const [dia] = montarDias([foto, foto, foto, msg('<imagem ocultada> Vão'), { ...foto, autor: 'Bruno' }])
  assert.deepEqual(dia.mensagens.map(m => [m.autor, rotuloDaMidia(m), m.texto]), [['Ana', '3 imagens', ''], ['Ana', 'imagem', 'Vão'], ['Bruno', 'imagem', '']])
})

test('busca ignora acento e separa por dia', () => {
  const lista = [msg('Vistoria às 8h'), msg('outra coisa'), msg('', { em: '2026-06-12T12:00:00Z', extra: 'a vistoría ficou para sexta' })]
  assert.deepEqual(montarDias(lista, 'VISTORIA').map(d => [d.dia, d.mensagens.length]), [['2026-06-10', 1], ['2026-06-12', 1]])
  assert.deepEqual(montarDias([msg('Bom dia', { autor: 'Ana | VerticalParts' }), msg('A ART saiu?')], 'art').map(d => d.mensagens.length), [1])
  assert.deepEqual(montarDias([msg('Custa (R$ 5)')], '(r$').length, 1)
  assert.deepEqual(montarDias(null), [])
})
