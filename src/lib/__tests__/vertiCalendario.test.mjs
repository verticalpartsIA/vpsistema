// Rodar: node --test src/lib/__tests__/vertiCalendario.test.mjs
// O repositório é público: todos os nomes, obras e datas daqui são inventados.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  diasDoMes, filtrarEventos, lerPrazosDoDiario, montarCalendario, nomeCurto, nomeDoMes, nosProximos, separarNoTempo, somarMes,
} from '../vertiCalendario.js'

const AGORA = new Date('2026-06-10T15:00:00Z')
const painel = (compromissos = []) => ({ obras: [{ id: 'a', nome: 'Torre Exemplo', compromissos }] })
const montar = (obra, compromissos) => montarCalendario({ obras: [{ id: 'a', ...obra }], feriados: [{ em: '2026-06-11', nome: 'Feriado Exemplo' }] }, painel(compromissos), AGORA)
const equipamento = (campos) => ({ id: 'e1', dossie: 'd1', serie: '900.0001', apelido: null, avanco: 0, etapas: null, ...campos })
const resumo = (c) => c.eventos.map(e => [e.data, e.titulo, e.situacao])

test('a data prevista que passou sem registro é apontada, e a futura é prevista', () => {
  const c = montar({ equipamentos: [equipamento({ inicio_previsto: '2026-06-01', termino_previsto: '2026-07-01' })] })
  assert.deepEqual(resumo(c), [['2026-06-01', 'Início da instalação', 'passou'], ['2026-07-01', 'Término da instalação', 'previsto']])
})

test('com a data real, a prevista vira só uma nota', () => {
  const c = montar({ equipamentos: [equipamento({ inicio_previsto: '2026-06-01', inicio_real: '2026-06-03', termino_previsto: '2026-06-10' })] })
  assert.deepEqual(resumo(c), [['2026-06-03', 'Instalação começou', 'feito'], ['2026-06-10', 'Término da instalação', 'hoje']])
  assert.equal(c.eventos[0].nota, 'previsto para 01/06')
})

test('equipamentos com a mesma data viram um evento, com os dois dentro', () => {
  const c = montar({ equipamentos: [equipamento({ termino_previsto: '2026-07-01' }), equipamento({ id: 'e2', serie: '900.0002', apelido: 'Elevador 2', termino_previsto: '2026-07-01' })] })
  assert.equal(c.eventos.length, 1)
  assert.deepEqual(c.eventos[0].itens, ['900.0001', '900.0002 (Elevador 2)'])
})

const navio = (campos) => ({ nome: '1º embarque', etapa: 'Embarque', saida: null, chegou: null, entrega: null, importacao: { chegada: '2026-06-08', navio: 'NAVIO UM', atualizado: null }, rastreio: { chegada: '2026-06-20', navio: 'NAVIO DOIS', atualizado: null }, ...campos })

test('chegada diferente na Importação e no rastreio aparece nas duas datas, com o aviso', () => {
  const c = montar({ embarques: [navio()] })
  assert.deepEqual(resumo(c), [['2026-06-08', 'Chegada do navio, pela Importação', 'passou'], ['2026-06-20', 'Chegada do navio, pelo rastreio', 'previsto']])
  assert.equal(c.eventos[0].nota, 'diverge: o rastreio mostra 20/06, navio NAVIO DOIS')
  assert.equal(c.eventos[1].nota, 'diverge: a Importação mostra 08/06, navio NAVIO UM')
})

test('chegada confirmada ou igual nas duas fontes aparece uma vez só', () => {
  assert.deepEqual(resumo(montar({ embarques: [navio({ chegou: '2026-06-09' })] })), [['2026-06-09', 'Chegada do navio confirmada', 'feito']])
  assert.deepEqual(resumo(montar({ embarques: [navio({ importacao: { chegada: '2026-06-20' } })] })), [['2026-06-20', 'Chegada do navio', 'previsto']])
})

test('o que não tem data é avisado, em vez de parecer obra tranquila', () => {
  const c = montar({ equipamentos: [equipamento({}), equipamento({ id: 'e2', serie: '900.0002', inicio_real: '2026-06-01' })], embarques: [navio({ importacao: {}, rastreio: {} })] }, [{ data: null, oQue: 'x' }])
  assert.deepEqual(c.avisos[0].falta, ['Sem início e sem término previstos: 900.0001', 'Sem término previsto: 900.0002', 'Navio sem previsão de chegada: 1º embarque', '1 cobrança sem data exata'])
  assert.deepEqual(montar({}).avisos[0].falta, ['Sem equipamento cadastrado no HUB'])
})

test('ano digitado errado sai do calendário e vai para a lista a corrigir', () => {
  const c = montar({ equipamentos: [equipamento({ art_inicio: '2006-06-01', inicio_real: '2026-06-01', termino_real: '2026-06-02' })] })
  assert.equal(c.eventos.some(e => e.data.startsWith('2006')), false)
  assert.deepEqual(c.avisos[0].conferir, ['Início da ART, 900.0001 está com a data 01/06/2006'])
})

test('ART vencida pesa na obra em andamento e não na obra entregue', () => {
  const art = { art_inicio: '2026-05-01', art_fim: '2026-05-02' }
  const fim = (campos) => montar({ equipamentos: [equipamento({ ...art, ...campos })] }).eventos.find(e => e.titulo === 'Fim da ART')
  assert.equal(fim({}).situacao, 'passou')
  assert.match(fim({}).nota, /dura só um dia/)
  assert.equal(fim({ termino_real: '2026-06-01' }).situacao, 'feito')
})

test('diário do montador traz as notas, e o envio sem nota não repete a etapa do dia', () => {
  const equipamentos = [equipamento({ etapas: [{ em: '2026-06-02', nome: 'Guias' }] })]
  const c = montar({ equipamentos, andamento: [{ em: '2026-06-02', dossie: 'd1', notas: [] }, { em: '2026-06-03', dossie: 'd1', notas: ['Poço limpo\nhoje'] }, { em: '2026-06-04', dossie: 'd1', notas: [], pelo_escritorio: true }] })
  assert.deepEqual(resumo(c), [['2026-06-02', 'Etapas da montagem', 'feito'], ['2026-06-03', 'Diário do montador', 'feito'], ['2026-06-04', 'Diário lançado pelo escritório', 'feito']])
  assert.deepEqual(c.eventos[1].itens, ['900.0001: Poço limpo hoje'])
})

test('vistoria concluída, aberta e marcada', () => {
  const c = montar({ vistorias: [{ fim: '2026-06-02', inicio: '2026-06-01' }, { inicio: '2026-06-03' }, { agendada: '2026-06-20' }] })
  assert.deepEqual(resumo(c), [['2026-06-02', 'Vistoria concluída', 'feito'], ['2026-06-03', 'Vistoria começou', 'passou'], ['2026-06-20', 'Vistoria marcada', 'previsto']])
})

const DIARIO = `# Diário
## Compromissos
| Quem | O quê | Prazo prometido | Situação | Origem |
|---|---|---|---|---|
| Ana (Obra) | Liberar o poço | 01/07/2026 | no prazo | 01/06 |
| Bruno | Enviar a planta | **05/06** | VENCIDO | 01/06 |
| Carla | Já entregou | 04/06 | cumprido em 04/06 | 01/06 |
| Davi | Sem dia certo | 1ª quinzena de 07/2026 | no prazo | 01/06 |

## Pendências
| Quem | O quê | Prazo | Situação |
| Eva | Não é compromisso | 02/07/2026 | aberto |
`

test('do diário só entra a linha de compromisso aberto com data exata', () => {
  assert.deepEqual(lerPrazosDoDiario(DIARIO, '2026-06-10'), [{ data: '2026-07-01', quem: 'Ana (Obra)', oQue: 'Liberar o poço' }, { data: '2026-06-05', quem: 'Bruno', oQue: 'Enviar a planta' }])
  assert.deepEqual(lerPrazosDoDiario('## Compromissos\nNenhum.', '2026-06-10'), [])
  assert.deepEqual(lerPrazosDoDiario(null, '2026-06-10'), [])
})

test('prazo do diário que repete uma cobrança do grupo conta uma vez só', () => {
  const c = montar({ diario: { texto: DIARIO, atualizado: '2026-06-10T12:00:00Z' } }, [{ data: '2026-06-05', responsavel: 'Bruno Modelo', oQue: 'Enviar a planta' }])
  assert.deepEqual(resumo(c), [['2026-06-05', 'Cobranças do grupo', 'passou'], ['2026-07-01', 'Prazos do diário da obra', 'previsto']])
})

test('passado, hoje e futuro, com as cobranças vencidas à parte', () => {
  const c = montar({ equipamentos: [equipamento({ inicio_previsto: '2026-06-01', termino_previsto: '2026-06-17' })] }, [{ data: '2026-06-01', oQue: 'x' }, { data: '2026-06-10', oQue: 'y' }])
  const t = separarNoTempo(c.eventos)
  assert.deepEqual([t.passou.length, t.hoje.length, t.previsto.length, t.vencidas], [1, 1, 1, 1])
  assert.equal(nosProximos(c.eventos, c.hoje, 7), 1)
  assert.equal(nosProximos(c.eventos, c.hoje, 6), 0)
  assert.equal(filtrarEventos(c.eventos, { tipo: 'prazos' }).length, 2)
  assert.equal(filtrarEventos(c.eventos, { obra: 'outra' }).length, 0)
})

test('prazo vencido que só está no diário continua no passado, e não vai para a contagem à parte', () => {
  const texto = '## Compromissos\n| Quem | O que | Prazo | Situação |\n|---|---|---|---|\n| Bruno | Liberar o poço | 01/06/2026 | aberto |'
  const t = separarNoTempo(montar({ diario: { texto, atualizado: '2026-06-09T12:00:00Z' } }).eventos)
  assert.deepEqual([t.passou.map(e => e.itens), t.vencidas], [[['Bruno: Liberar o poço']], 0])
})

test('grade do mês começa no domingo e cobre o mês inteiro', () => {
  const junho = diasDoMes('2026-06')
  assert.equal(junho[0].iso, '2026-05-31')
  assert.equal(junho.length, 35)
  assert.equal(diasDoMes('2026-08').length, 42)
  assert.equal(diasDoMes('2027-02').filter(d => d.doMes).length, 28)
  assert.equal(somarMes('2026-12', 1), '2027-01')
  assert.equal(somarMes('2026-01', -1), '2025-12')
  assert.equal(nomeDoMes('2026-06'), 'Junho de 2026')
})

test('todo título tem um nome curto', () => {
  const curto = (titulo) => nomeCurto({ titulo })
  assert.deepEqual(['Início da ART', 'Fim do alvará de instalação', 'Chegada do navio, pelo rastreio', 'Saída do navio', 'Vistoria marcada', 'Instalação terminou'].map(curto), ['Início ART', 'Fim alvará', 'Navio chega', 'Navio saiu', 'Vistoria', 'Término'])
})
