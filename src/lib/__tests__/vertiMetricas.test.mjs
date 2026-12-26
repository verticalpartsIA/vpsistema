// Rodar: node --test src/lib/__tests__/vertiMetricas.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatarTempo, aplicarEncerramentos, visaoDoPerfil, abertos, faixasDeIdade, porAssunto,
  situacaoDoGrupo, gruposPorUrgencia, emColunas, marcos,
  mediana, percentil, resumoRespostas, periodos, serieDiaria, distribuicao, mapaDeChegada, porGrupo, porPessoa,
} from '../vertiMetricas.js'
import { GRUPOS, PEDIDOS, PESSOA_DEMO, RESPOSTAS } from '../vertiDados.js'

test('formata o tempo corrido em minutos, horas e dias', () => {
  assert.equal(formatarTempo(35), '35 min')
  assert.equal(formatarTempo(420), '7 h')
  assert.equal(formatarTempo(190), '3 h 10 min')
  assert.equal(formatarTempo(2400), '1 d 16 h')
})

test('grupo sem coleta fica desconhecido, nunca "em dia"', () => {
  const semColeta = GRUPOS.find(g => g.cobertura === 'indisponivel')
  assert.equal(situacaoDoGrupo(semColeta, []).rotulo, '—')
})

test('leitura parcial sem pedido aberto diz "nada visto", não "em dia"', () => {
  assert.equal(situacaoDoGrupo({ id: 'z', cobertura: 'parcial' }, []).rotulo, 'nada visto')
  assert.equal(situacaoDoGrupo({ id: 'z', cobertura: 'completa' }, []).rotulo, 'em dia')
})

test('grupos vêm do mais parado ao mais em dia', () => {
  const lista = gruposPorUrgencia(GRUPOS, PEDIDOS)
  assert.equal(lista[0].id, 'd')
  assert.equal(lista.at(-1).cobertura, 'indisponivel')
})

test('colaborador só vê obras e os próprios pedidos; líder só a área dele', () => {
  const colab = visaoDoPerfil(GRUPOS, PEDIDOS, 'colaborador', PESSOA_DEMO)
  assert.ok(colab.grupos.every(g => g.tipo === 'obras'))
  assert.ok(colab.pedidos.every(p => p.responsavel === PESSOA_DEMO))
  const lider = visaoDoPerfil(GRUPOS, PEDIDOS, 'lider', PESSOA_DEMO)
  assert.ok(lider.grupos.every(g => g.area === 'Obras'))
})

test('"vou verificar" conta como prometido e continua aberto', () => {
  const art = PEDIDOS.find(p => p.id === 1)
  assert.ok(abertos(PEDIDOS).includes(art))
  assert.equal(emColunas(PEDIDOS).find(c => c.id === 'prometido').itens.some(p => p.id === 1), true)
  assert.deepEqual(marcos(art).map(x => x.feito), [true, true, false, false])
})

test('encerrar por uma pessoa fecha o pedido sem inventar uma resposta; reabrir devolve', () => {
  const fechado = aplicarEncerramentos(PEDIDOS, { 2: true }).find(p => p.id === 2)
  assert.equal(fechado.lado, 'resolvido')
  assert.deepEqual(marcos(fechado).map(x => x.feito), [true, true, false, true])
  assert.equal(aplicarEncerramentos(PEDIDOS, { 2: false }).find(p => p.id === 2).lado, 'nos')
})

test('contagens por idade e por assunto somam os pedidos abertos', () => {
  const total = abertos(PEDIDOS).length
  assert.equal(faixasDeIdade(PEDIDOS).reduce((s, f) => s + f.n, 0), total)
  assert.equal(porAssunto(PEDIDOS).reduce((s, a) => s + a.n, 0), total)
})

test('mediana e percentil 90; sem eventos não viram zero', () => {
  assert.equal(mediana([10, 30, 20]), 20)
  assert.equal(mediana([10, 20, 30, 41]), 25)
  assert.equal(percentil([1, 2, 3, 4, 5, 6, 7, 8, 9, 100], 90), 9)
  assert.deepEqual(resumoRespostas([]), { n: 0, mediana: null, p90: null })
})

test('grupo sem coleta não tem eventos nem tempo de resposta', () => {
  const semColeta = porGrupo(GRUPOS, RESPOSTAS, PEDIDOS).find(g => g.cobertura === 'indisponivel')
  assert.equal(semColeta.n, 0)
  assert.equal(semColeta.mediana, null)
})

test('os dois períodos, a série diária e a distribuição contam os mesmos eventos', () => {
  const { atual, anterior } = periodos(RESPOSTAS)
  assert.equal(atual.length + anterior.length, RESPOSTAS.length)
  assert.equal(serieDiaria(RESPOSTAS).reduce((s, d) => s + d.n, 0), atual.length)
  assert.equal(distribuicao(atual).reduce((s, f) => s + f.n, 0), atual.length)
})

test('o mapa de chegada soma todos os pedidos por dia e hora', () => {
  const total = mapaDeChegada(RESPOSTAS).flatMap(l => l.horas).reduce((s, n) => s + n, 0)
  assert.equal(total, RESPOSTAS.length)
})

test('equipe vem em ordem alfabética, sem ranking, com as abertas de cada um', () => {
  const lista = porPessoa(RESPOSTAS, PEDIDOS)
  const nomes = lista.map(p => p.nome)
  assert.deepEqual(nomes, [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')))
  assert.equal(lista.find(p => p.nome === PESSOA_DEMO).abertas, 1)
  assert.equal(nomes.includes('Montadora terceirizada') || nomes.includes('Fornecedor X'), false)
})
