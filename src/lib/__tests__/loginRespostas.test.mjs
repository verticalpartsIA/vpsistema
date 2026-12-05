// Rodar: node --test src/lib/__tests__/loginRespostas.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { lerResposta, classificarCodigo, combinarConfirmacoes, MENSAGEM_RECUSADO } from '../loginRespostas.js'

const aceito = (c) => Boolean(c?.ok)
const tipo = (status, corpo) => classificarCodigo({ status, corpo }, aceito).tipo

test('200 com corpo aceito é ok', () => assert.equal(tipo(200, { ok: true }), 'ok'))
test('200 com corpo inesperado é falha', () => assert.equal(tipo(200, {}), 'falha'))
test('400 e 401 são código recusado, com a mensagem da tela', () => {
  assert.equal(tipo(400, { error: 'x' }), 'recusado')
  assert.equal(classificarCodigo({ status: 401, corpo: { error: 'Entre novamente' } }, aceito).mensagem, MENSAGEM_RECUSADO)
})
test('429 é bloqueio e mantém o texto do servidor', () => {
  const r = classificarCodigo({ status: 429, corpo: { error: 'Muitas tentativas.' } }, aceito)
  assert.deepEqual(r, { tipo: 'bloqueado', mensagem: 'Muitas tentativas.' })
})
test('403, 409, 500, 502 e sem rede são falha, não código errado', () => {
  for (const status of [403, 409, 500, 502, undefined]) assert.equal(tipo(status, undefined), 'falha')
})
test('lê o corpo de um erro HTTP', async () => {
  const error = { context: { status: 429, json: async () => ({ error: 'calma' }) } }
  assert.deepEqual(await lerResposta({ data: null, error }), { status: 429, corpo: { error: 'calma' } })
})
test('corpo ilegível ou falta de rede não quebram a leitura', async () => {
  const error = { context: new TypeError('rede') }
  assert.deepEqual(await lerResposta({ data: null, error }), { status: undefined, corpo: null })
})
test('na recuperação, bloqueio vence falha, que vence recusa', () => {
  const [b, f, r] = ['bloqueado', 'falha', 'recusado'].map((t) => ({ tipo: t }))
  assert.equal(combinarConfirmacoes([f, b]).tipo, 'bloqueado')
  assert.equal(combinarConfirmacoes([r, f]).tipo, 'falha')
})
test('na recuperação, aponta só o código errado', () => {
  const res = combinarConfirmacoes([{ tipo: 'ok' }, { tipo: 'recusado' }])
  assert.deepEqual(res.errados, [1])
  assert.match(res.mensagem, /WhatsApp/)
})
test('na recuperação, os dois certos liberam a nova senha', () => {
  assert.equal(combinarConfirmacoes([{ tipo: 'ok' }, { tipo: 'ok' }]).tipo, 'ok')
})
