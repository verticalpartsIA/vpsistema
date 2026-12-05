// Gravação dos bloqueios de sistema (module_permissions só guarda can_access = false).
//
// Nunca apagar tudo para regravar: se a segunda chamada falhar, a pessoa fica
// com acesso a todos os sistemas. Aqui grava-se só a diferença, bloqueando
// ANTES de liberar — qualquer falha no meio deixa a pessoa com mais bloqueios,
// nunca com menos. De quebra, só o que mudou dispara o aviso aos satélites.

/**
 * `managed` são os sistemas exibidos na tela (ativos). Bloqueio de sistema fora
 * dessa lista (inativo, ou criado depois da tela carregar) nunca é tocado.
 */
export function diffModuleBlocks({ managed, current, desired }) {
  const has = new Set(current)
  const want = new Set(desired)
  return {
    toBlock:   managed.filter(s => want.has(s) && !has.has(s)),
    toUnblock: managed.filter(s => !want.has(s) && has.has(s)),
  }
}

/**
 * Devolve `{ error, blocked }`. `blocked` é a lista de bloqueios da pessoa
 * depois da gravação; `null` quando nada mudou ou quando o estado é incerto
 * (falhou e não deu para reler).
 */
export async function saveModuleBlocks(client, userId, current, { toBlock, toUnblock }) {
  if (!toBlock.length && !toUnblock.length) return { error: null, blocked: null }

  let error = null
  let unconfirmed = false

  if (toBlock.length) {
    // Os satélites só são avisados em INSERT e DELETE. Sobre uma linha antiga de
    // liberação (can_access true ou nulo) o bloqueio viraria UPDATE, sem aviso:
    // ela sai antes. Tirá-la não muda o acesso, que já é liberado por padrão.
    ;({ error } = await client.from('module_permissions')
      .delete().eq('user_id', userId).in('module_slug', toBlock).not('can_access', 'is', false))
    if (!error) {
      const rows = toBlock.map(module_slug => ({ user_id: userId, module_slug, can_access: false }))
      ;({ error } = await client.from('module_permissions').upsert(rows, { onConflict: 'user_id,module_slug' }))
    }
  }

  if (!error && toUnblock.length) {
    const res = await client.from('module_permissions')
      .delete().eq('user_id', userId).in('module_slug', toUnblock)
      .select('module_slug')
    error = res.error
    // A RLS não devolve erro quando esconde as linhas (ex.: sessão vencida):
    // o delete "dá certo" sem apagar nada.
    if (!error && (res.data?.length ?? 0) < toUnblock.length) {
      unconfirmed = true
      error = { message: 'O banco não confirmou a liberação de todos os sistemas.' }
    }
  }

  // Sob a mesma RLS que escondeu as linhas, a releitura não é confiável.
  if (unconfirmed) return { error, blocked: null }

  const read = await client.from('module_permissions')
    .select('module_slug').eq('user_id', userId).eq('can_access', false)
  if (!read.error) return { error, blocked: (read.data || []).map(r => r.module_slug) }
  if (error) return { error, blocked: null }
  return { error: null, blocked: [...current.filter(s => !toUnblock.includes(s)), ...toBlock] }
}
