// Rodar: node --experimental-strip-types --test supabase/functions-hub/verti-relatorios/__tests__/limpeza.test.mjs
// O repositório é público: nomes, números e textos daqui são inventados.
import test from 'node:test'
import assert from 'node:assert/strict'
import { limparDatas, limparGrupos, limparHistorico, limparMensagens, limparRelato, limparTexto, nomeadorDeAutores } from '../limpeza.ts'

const CONTATOS = { '90001111': 'Ana Exemplo' }

test('menção com número vira nome quando o contato é conhecido', () => {
  assert.equal(limparTexto('@5511990001111, a ART saiu?', CONTATOS), '@Ana Exemplo, a ART saiu?')
  assert.equal(limparTexto('@123456789012345 pode ver?', CONTATOS), '@contato sem nome pode ver?')
})

test('documentos, placas, telefones e e-mails não saem do servidor', () => {
  const t = limparTexto('Motorista: Fulano\nCPF: 000.111.222-33\nRG: 12.345.678-9\nCNH: 01234567890\nPLACAS: ABC1234 / XYZ1D23\nTel (11) 90000-2222\nfulano@exemplo.com')
  assert.doesNotMatch(t, /\d{3}/)
  assert.doesNotMatch(t, /exemplo\.com|ABC|XYZ/)
  assert.match(t, /Motorista: Fulano/)
  assert.equal(limparTexto('CPF 00011122233'), 'CPF [oculto]')
  assert.equal(limparTexto('RG:12345678-X ok'), 'RG:[oculto] ok')
})

test('telefone em qualquer formato comum é ocultado', () => {
  for (const n of ['+55 11 90000-2222', '5511900002222', '11900002222', '(11) 90000 2222', '11 3000-2222', '+5511900002222']) {
    assert.equal(limparTexto(`Ligar ${n} hoje`), 'Ligar [telefone oculto] hoje', n)
  }
})

test('endereço pessoal some junto do documento, e o endereço da obra continua', () => {
  assert.equal(limparTexto('Endereço: rua A, 10\nEmail: x@y.com'), 'Endereço: [oculto]\nEmail: [e-mail oculto]')
  assert.equal(limparTexto('Endereço: rua A, 10\nEntrega às 8h'), 'Endereço: rua A, 10\nEntrega às 8h')
})

test('ficha pessoal de ajudante e número solto de documento são ocultados', () => {
  assert.equal(limparTexto('Questionário de segurança: não para todas\nRua A 10'), '[ficha pessoal de ajudante oculta]')
  assert.equal(limparTexto('Responsável\n00011122233\nAssinatura'), 'Responsável\n[número oculto]\nAssinatura')
})

test('número de obra, pedido, data e medida continua legível', () => {
  const t = 'Obra VPNI-OB0099, pedido 12345, série 500.0999, 2000 kg, 23/12/2026 às 14:30, R$ 1.234,56, embarque 152º'
  assert.equal(limparTexto(t), t)
  assert.equal(limparTexto('NF 000123456 e contêiner ABCU1234567, PI 26ABC-20260609052B'), 'NF 000123456 e contêiner ABCU1234567, PI 26ABC-20260609052B')
})

test('cartão de contato fica só com o nome', () => {
  assert.equal(
    limparTexto('Contato: BEGIN:VCARD\nVERSION:3.0\nFN:Guincho Modelo\nTEL;waid=5511900002222:+55 11 90000-2222\nPHOTO;BASE64:/9j/AAAA\nEND:VCARD'),
    'Contato: Guincho Modelo')
  assert.equal(limparTexto('BEGIN:VCARD\nFN:+55 11 90000-2222\nEND:VCARD'), '[telefone oculto]')
})

test('autor com número vira nome conhecido ou contato numerado', () => {
  const nomear = nomeadorDeAutores(CONTATOS)
  assert.equal(nomear('+55 11 99000-1111'), 'Ana Exemplo')
  assert.equal(nomear('+55 11 90000-2222'), 'Contato sem nome 1')
  assert.equal(nomear('123456789012345@lid'), 'Contato sem nome 2')
  assert.equal(nomear('+55 11 90000-2222'), 'Contato sem nome 1')
  assert.equal(nomear('Você'), 'Quem exportou a conversa')
  assert.equal(nomear('Bruno | Obra 510'), 'Bruno | Obra 510')
})

test('mensagens e grupos passam inteiros pela limpeza', () => {
  const [m] = limparMensagens([{ em: 'x', autor: '5511990001111', verti: false, tipo: 'audio', texto: null, extra: 'liga no 11 90000-2222' }], CONTATOS)
  assert.deepEqual(m, { em: 'x', autor: 'Ana Exemplo', verti: false, tipo: 'audio', texto: null, extra: 'liga no [telefone oculto]' })
  const [g] = limparGrupos([{
    id: '1', autores: ['+55 11 99000-1111', 'Ana Exemplo'], pessoas: null, rascunho: null, acompanhamento: null,
    postado: { data_ref: '2026-06-10', texto: '@5511990001111 ok' },
  }], CONTATOS)
  assert.deepEqual(g.autores, ['Ana Exemplo'])
  assert.deepEqual(g.postado, { data_ref: '2026-06-10', texto: '@Ana Exemplo ok' })
  assert.equal(g.rascunho, null)
})

test('cobranças também passam pela limpeza, sem mexer no resto', () => {
  const c = (o_que, resposta = null) => ({ n: 1, o_que, resposta, prazo: '05/06', responsavel: 'Ana' })
  const [g] = limparGrupos([{
    id: '1', autores: [], agenda: [c('Ligar no 11 90000-2222')],
    rascunho: { data_ref: '2026-06-10', texto: 'ok', compromissos: [c('Conferir', 'CPF 000.111.222-33')] },
  }])
  assert.deepEqual(g.agenda, [c('Ligar no [telefone oculto]')])
  assert.deepEqual(g.rascunho.compromissos, [c('Conferir', 'CPF [CPF oculto]')])
  assert.equal(limparGrupos([{ id: '2', autores: [], agenda: null }])[0].agenda, null)
})

test('dinheiro não aparece em relatório, diário nem cobrança', () => {
  assert.equal(limparRelato('Passagem até R$ 1.600,50 e frete de R$ 2 mil; sobra 300 reais'), 'Passagem até [valor oculto] e frete de [valor oculto]; sobra [valor oculto]')
  assert.equal(limparRelato('datas previstas/reais e 9 elevadores'), 'datas previstas/reais e 9 elevadores')
  assert.equal(limparRelato(null), null)
  const [g] = limparGrupos([{ agenda: [{ o_que: 'Cobrar R$ 10' }] }])
  assert.equal(g.agenda[0].o_que, 'Cobrar [valor oculto]')
})

test('histórico e datas da obra saem limpos, sem o e-mail de quem lançou', () => {
  const h = limparHistorico({ postados: [{ data_ref: '2026-06-10', texto: 'Ligar 11 90000-2222' }], rascunhos: null })
  assert.deepEqual(h, { postados: [{ data_ref: '2026-06-10', texto: 'Ligar [telefone oculto]' }], rascunhos: [] })
  const { obras: [o] } = limparDatas({ obras: [{ andamento: [{ em: '2026-06-10', notas: ['Flegado manualmente pelo operador (a@exemplo.com)', 'Guias prontas, CPF 00011122233'] }, { notas: null }], diario: { texto: 'R$ 5' }, dossies: null }] })
  assert.deepEqual(o.andamento, [{ em: '2026-06-10', pelo_escritorio: true, notas: ['Guias prontas, CPF [oculto]'] }, { pelo_escritorio: false, notas: [] }])
  assert.equal(o.diario.texto, '[valor oculto]')
})
