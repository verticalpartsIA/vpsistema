// Rodar: node --test src/lib/__tests__/moduleBlocks.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { diffModuleBlocks, saveModuleBlocks } from '../moduleBlocks.js'

// Banco de mentira: guarda os bloqueios de uma pessoa e falha onde o teste mandar.
function banco(inicial, { falha = {}, deleteEscondido = false } = {}) {
  const linhas = new Set(inicial)
  const chamadas = []
  const erro = (op) => (falha[op] ? { message: `falha no ${op}` } : null)
  const client = {
    from: () => ({
      upsert: async (rows) => {
        chamadas.push('upsert')
        if (!erro('upsert')) rows.forEach(r => linhas.add(r.module_slug))
        return { error: erro('upsert') }
      },
      delete: () => ({ eq: () => ({ in: (_c, slugs) => ({ select: async () => {
        chamadas.push('delete')
        if (erro('delete')) return { data: null, error: erro('delete') }
        if (deleteEscondido) return { data: [], error: null }
        const apagadas = slugs.filter(s => linhas.delete(s))
        return { data: apagadas.map(module_slug => ({ module_slug })), error: null }
      } }) }) }),
      select: () => ({ eq: () => ({ eq: async () => {
        chamadas.push('select')
        return erro('select')
          ? { data: null, error: erro('select') }
          : { data: [...linhas].map(module_slug => ({ module_slug })), error: null }
      } }) }),
    }),
  }
  return { client, linhas, chamadas }
}

const managed = ['a', 'b', 'c']
const salvar = (db, current, desired) =>
  saveModuleBlocks(db.client, 'u1', current, diffModuleBlocks({ managed, current, desired }))

test('bloqueio de sistema inativo nunca entra na liberação', () => {
  assert.deepEqual(
    diffModuleBlocks({ managed, current: ['a', 'inativo'], desired: [] }),
    { toBlock: [], toUnblock: ['a'] },
  )
})

test('só a diferença é gravada, bloqueando antes de liberar', async () => {
  const db = banco(['a', 'inativo'])
  const r = await salvar(db, ['a', 'inativo'], ['b'])
  assert.equal(r.error, null)
  assert.deepEqual([...db.linhas].sort(), ['b', 'inativo'])
  assert.deepEqual(db.chamadas, ['upsert', 'delete', 'select'])
})

test('sem mudança não chama o banco', async () => {
  const db = banco(['a'])
  assert.deepEqual(await salvar(db, ['a'], ['a']), { error: null, blocked: null })
  assert.deepEqual(db.chamadas, [])
})

test('falha ao bloquear não libera nada', async () => {
  const db = banco(['a'], { falha: { upsert: true } })
  const r = await salvar(db, ['a'], ['b'])
  assert.ok(r.error)
  assert.deepEqual([...db.linhas], ['a'])
  assert.ok(!db.chamadas.includes('delete'))
})

test('falha ao liberar deixa a pessoa com mais bloqueios, nunca menos', async () => {
  const db = banco(['a'], { falha: { delete: true } })
  const r = await salvar(db, ['a'], ['b'])
  assert.ok(r.error)
  assert.deepEqual(r.blocked.sort(), ['a', 'b'])
})

test('liberação que a RLS ignora em silêncio vira erro', async () => {
  const db = banco(['a'], { deleteEscondido: true })
  const r = await salvar(db, ['a'], [])
  assert.ok(r.error)
  assert.equal(r.blocked, null)
})

test('gravou mas não deu para reler: assume o resultado esperado', async () => {
  const db = banco(['a', 'inativo'], { falha: { select: true } })
  const r = await salvar(db, ['a', 'inativo'], ['b'])
  assert.equal(r.error, null)
  assert.deepEqual(r.blocked.sort(), ['b', 'inativo'])
})
