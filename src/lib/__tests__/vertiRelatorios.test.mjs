// Rodar: node --test src/lib/__tests__/vertiRelatorios.test.mjs
// O repositório é público: todos os nomes, obras e textos daqui são inventados.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  escolherRelatorio, hojeEmSaoPaulo, lerCompromissos, lerPrazo, lerRelatorio, montarObra, montarPainel, pedacos, relatorioAtrasado,
} from '../vertiRelatorios.js'

const DUET = `📋 *Obra Torre Exemplo – status 10/06*

🔴 *Problemas*
• *Prazo apertado:* faltam 3 elevadores. Saída: @Ana confirmar as datas.
• *Material:* sem confirmação de envio.

⏰ *Compromissos*
✅ @Bruno informou o total.
*Prazo passou*
2. @Ana, o vídeo foi enviado? (05/06)

❓ *Perguntas*
• @Carla, qual é o dia da entrega?

_Se já foi feito, desconsidere e confirme aqui no grupo._`

const VERTI = `<!-- grupo: X | enviado: True -->
📋 *Obra Galpão Modelo – COD-01 – status 09/06*
Sem novidades desde o relatório de 08/06.

🔴 *Recebimento sem confirmação:* volumes e avarias. @Ana
🔴 Sem contrato no sistema.
Falta a assinatura.
*Elevador 1* – instalação
• item do elevador
👉 Sugestão: enviar até 12/06.

📌 *Pendências (cliente)*
• Viga do térreo

⏰ Os compromissos 3 a 5 seguem em aberto.

❓ @Bruno, a ART saiu?
📊 *Semana*: nada avançou.
• linha da semana`

const quarta = new Date('2026-06-10T21:00:00Z') // 18h em São Paulo

test('lê o formato do Duet: problemas e perguntas, sem levar compromissos junto', () => {
  const r = lerRelatorio(DUET)
  assert.equal(r.obra, 'Torre Exemplo')
  assert.equal(r.semNovidades, null)
  assert.equal(r.problemas.length, 2)
  assert.deepEqual(r.perguntas, ['@Carla, qual é o dia da entrega?'])
})

test('lê o formato da Verti: um 🔴 por linha, pendências e pergunta solta', () => {
  const r = lerRelatorio(VERTI)
  assert.equal(r.obra, 'Galpão Modelo')
  assert.match(r.semNovidades, /^Sem novidades/)
  assert.deepEqual(r.problemas, ['*Recebimento sem confirmação:* volumes e avarias. @Ana', 'Sem contrato no sistema. Falta a assinatura.', 'Viga do térreo'])
  assert.deepEqual(r.perguntas, ['@Bruno, a ART saiu?'])
  assert.ok(!r.texto.includes('<!--'))
})

test('texto em formato desconhecido não quebra e continua inteiro', () => {
  const r = lerRelatorio('Bom dia, pessoal.\nSegue o resumo.')
  assert.deepEqual([r.problemas, r.perguntas], [[], []])
  assert.match(r.texto, /Segue o resumo/)
  assert.equal(lerRelatorio(null).texto, '')
})

test('prazo sem ano usa o ano mais perto do relatório', () => {
  assert.equal(lerPrazo('04/01', '2026-12-26'), '2027-01-04')
  assert.equal(lerPrazo('30/12', '2027-01-04'), '2026-12-30')
  assert.equal(lerPrazo('08/01/2027', '2026-12-26'), '2027-01-08')
  for (const p of ['sem data', '—', null, '2ª quinzena/01', '31/02']) assert.equal(lerPrazo(p, '2026-12-26'), null)
})

test('compromissos: separa vencido, hoje, a vencer e sem data, e tira o resolvido', () => {
  const c = lerCompromissos([
    { n: 1, o_que: 'a', prazo: '08/06', situacao: 'aberto' }, { n: 2, o_que: 'b', prazo: '10/06', situacao: 'aberto' },
    { n: 3, o_que: 'c', prazo: '12/06', situacao: 'aberto' }, { n: 4, o_que: 'd', prazo: '2ª quinzena/06', situacao: 'aberto' },
    { n: 5, o_que: 'e', prazo: '01/06', situacao: 'resolvido em 02/06' },
  ], '2026-06-09', '2026-06-10')
  assert.deepEqual(c.map(x => [x.n, x.quando, x.atraso]), [[1, 'vencido', 2], [2, 'hoje', 0], [3, 'a_vencer', -2], [4, 'sem_data', null]])
  assert.equal(c[3].prazo, '2ª quinzena/06')
  assert.deepEqual(lerCompromissos(null, '2026-06-09', '2026-06-10'), [])
})

test('ganha o relatório mais recente e, no mesmo dia, o que foi postado', () => {
  const rascunho = { data_ref: '2026-06-10', texto: 'rascunho', texto_postado: null }
  assert.equal(escolherRelatorio({ rascunho, postado: { data_ref: '2026-06-09', texto: 'ontem' } }).texto, 'rascunho')
  assert.equal(escolherRelatorio({ rascunho, postado: { data_ref: '2026-06-10', texto: 'verti' } }).texto, 'verti')
  assert.equal(escolherRelatorio({ rascunho: { ...rascunho, texto_postado: 'conferido' }, postado: { data_ref: '2026-06-10', texto: 'verti' } }).texto, 'conferido')
  assert.equal(escolherRelatorio({}), null)
})

test('relatório só conta como atrasado depois do horário e fora do fim de semana', () => {
  assert.equal(relatorioAtrasado('2026-06-09', quarta), true)
  assert.equal(relatorioAtrasado('2026-06-09', new Date('2026-06-10T13:00:00Z')), false) // quarta, 10h
  assert.equal(relatorioAtrasado('2026-06-05', new Date('2026-06-07T20:00:00Z')), false) // domingo, relatório de sexta
  assert.equal(relatorioAtrasado('2026-06-05', new Date('2026-06-08T13:00:00Z')), false) // segunda de manhã
})

test('o dia vira à meia-noite de São Paulo, não de Londres', () => {
  assert.equal(hojeEmSaoPaulo(new Date('2026-06-11T02:00:00Z')), '2026-06-10')
})

test('relatório da Verti usa a agenda oficial; o do Duet usa os próprios compromissos', () => {
  const agenda = [{ n: 9, o_que: 'agenda', prazo: '01/06', situacao: 'aberto' }]
  const rascunho = { data_ref: '2026-06-10', texto: DUET, compromissos: [{ n: 1, o_que: 'duet', prazo: '01/06', situacao: 'aberto' }], observacoes: 'nota' }
  const duet = montarObra({ nome: '(INTERNO) TORRE', rascunho, agenda }, quarta)
  assert.deepEqual([duet.vencidos[0].oQue, duet.notas, duet.novidade], ['duet', ['nota'], true])
  const verti = montarObra({ nome: '(INTERNO) GALPAO', rascunho: { ...rascunho, data_ref: '2026-06-01' }, postado: { data_ref: '2026-06-09', texto: VERTI }, agenda }, quarta)
  assert.deepEqual([verti.vencidos[0].oQue, verti.notas, verti.novidade], ['agenda', [], false])
})

test('grupo sem relatório aparece no painel, no fim, e não como "em dia"', () => {
  const p = montarPainel({ grupos: [
    { nome: '(Interno) Sem Nada', agenda: [{ n: 1, o_que: 'x', prazo: '01/06', situacao: 'aberto' }] },
    { nome: 'Interno (Torre)', rascunho: { data_ref: '2026-06-10', texto: DUET } },
  ] }, quarta)
  assert.deepEqual(p.obras.map(o => o.nome), ['Torre Exemplo', 'Sem Nada'])
  assert.equal(p.obras[1].relatorio, null)
  // A cobrança da agenda oficial continua contando mesmo sem relatório do grupo.
  assert.deepEqual([p.totais.obras, p.totais.comRelatorio, p.totais.vencidos], [2, 1, 1])
  assert.deepEqual(montarPainel(null).obras, [])
})

test('só endereço do HUB vira link, e nada vira HTML', () => {
  const p = pedacos('*Diário* de @José: https://hub.vpsistema.com/x/1 e https://outro.com <b>oi</b>')
  assert.deepEqual(p.filter(x => x.tipo !== 'texto'), [
    { tipo: 'negrito', texto: 'Diário' }, { tipo: 'pessoa', texto: '@José' }, { tipo: 'link', texto: 'https://hub.vpsistema.com/x/1' }])
  assert.match(p.at(-1).texto, /https:\/\/outro\.com <b>oi<\/b>/)
})

test('cobrança diz há quantos dias espera, contados até hoje', () => {
  const [c, semInicio] = lerCompromissos([
    { n: 1, o_que: 'x', prazo: '05/06', cobrado_desde: '01/06', situacao: 'aberto' }, { n: 2, o_que: 'y', prazo: '—', situacao: 'aberto' },
  ], '2026-06-08', '2026-06-10')
  assert.deepEqual([c.desde, c.espera, c.atraso], ['2026-06-01', 9, 5])
  assert.deepEqual([semInicio.desde, semInicio.espera], [null, null])
})

test('grupo parado é o que passou de 7 dias sem conversa da equipe, ou nunca conversou', () => {
  const obra = (ultima_conversa) => montarObra({ id: 'a1', nome: '(Interno) Torre', ultima_conversa }, quarta)
  assert.deepEqual([obra('2026-06-03T12:00:00Z').semConversa, obra('2026-06-03T12:00:00Z').parado], [7, false])
  assert.equal(obra('2026-06-02T12:00:00Z').parado, true)
  assert.deepEqual([obra(null).semConversa, obra(null).parado], [null, true])
})

test('gestor fora da lista de pessoas é apontado, e sem lista ninguém é acusado', () => {
  const gestores = (pessoas) => montarObra({ id: 'a1', nome: 'Torre', pessoas, gestores: ['Bruno Modelo', 'Ana'] }, quarta).gestores
  assert.deepEqual(gestores(['Ana Exemplo', 'Carla']), [{ nome: 'Bruno Modelo', noGrupo: false }, { nome: 'Ana', noGrupo: true }])
  assert.ok(gestores(null).every(g => g.noGrupo))
})

test('itálico do WhatsApp é reconhecido, e nome com sublinhado continua inteiro', () => {
  assert.deepEqual(pedacos('_Confirme aqui._ Ver tela_nova_1'), [{ tipo: 'italico', texto: 'Confirme aqui.' }, { tipo: 'texto', texto: ' Ver tela_nova_1' }])
})
