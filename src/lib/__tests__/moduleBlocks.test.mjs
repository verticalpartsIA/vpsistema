// Rodar: node --test src/lib/__tests__/moduleBlocks.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { diffModuleBlocks, saveModuleBlocks } from '../moduleBlocks.js'

// Banco de mentira: guarda as linhas de uma pessoa, anota os avisos que os
// gatilhos disparariam (só INSERT e DELETE) e falha onde o teste mandar.
function banco(bloqueados, { falha = {}, deleteEscondido = false, liberadosAntigos = [] } = {}) {
  const linhas = new Map([...bloqueados.map(s => [s, false]), ...liberadosAntigos.map(s => [s, true])])
  const chamadas = []
  const avisos = []
  const erro = (op) => (falha[op] ? { message: `falha no ${op}` } : null)
  const apagar = (slugs, filtro) => slugs.filter(s => linhas.has(s) && filtro(linhas.get(s))).map(s => {
    linhas.delete(s)
    avisos.push(`delete ${s}`)
    return { module_slug: s }
  })
  const client = {
    from: () => ({
      upsert: async (rows) => {
        chamadas.push('upsert')
        if (!erro('upsert')) rows.forEach(r => {
          if (!linhas.has(r.module_slug)) avisos.push(`insert ${r.module_slug}`)
          linhas.set(r.module_slug, r.can_access)
        })
        return { error: erro('upsert') }
      },
      delete: () => ({ eq: () => ({ in: (_c, slugs) => ({
        // limpeza das linhas antigas de liberação
        not: async () => {
          chamadas.push('limpeza')
          if (!erro('limpeza')) apagar(slugs, v => v !== false)
          return { error: erro('limpeza') }
        },
        // liberação
        select: async () => {
          chamadas.push('delete')
          if (erro('delete')) return { data: null, error: erro('delete') }
          if (deleteEscondido) return { data: [], error: null }
          return { data: apagar(slugs, () => true), error: null }
        },
      }) }) }),
      select: () => ({ eq: () => ({ eq: async () => {
        chamadas.push('select')
        return erro('select')
          ? { data: null, error: erro('select') }
          : { data: [...linhas].filter(([, v]) => v === false).map(([module_slug]) => ({ module_slug })), error: null }
      } }) }),
    }),
  }
  return { client, linhas, chamadas, avisos }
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
  assert.deepEqual([...db.linhas.keys()].sort(), ['b', 'inativo'])
  assert.deepEqual(db.chamadas, ['limpeza', 'upsert', 'delete', 'select'])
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
  assert.deepEqual([...db.linhas.keys()], ['a'])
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

test('bloquear sobre linha antiga de liberação ainda avisa o satélite', async () => {
  const db = banco([], { liberadosAntigos: ['b'] })
  const r = await salvar(db, [], ['b'])
  assert.equal(r.error, null)
  assert.deepEqual(r.blocked, ['b'])
  assert.deepEqual(db.avisos, ['delete b', 'insert b'])
})

test('falha ao tirar a linha antiga não grava bloqueio mudo nem libera nada', async () => {
  const db = banco(['a'], { liberadosAntigos: ['b'], falha: { limpeza: true } })
  const r = await salvar(db, ['a'], ['b'])
  assert.ok(r.error)
  assert.deepEqual(r.blocked, ['a'])
  assert.ok(!db.chamadas.includes('upsert') && !db.chamadas.includes('delete'))
})
