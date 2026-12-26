// Dados 100% FICTÍCIOS do Painel Verti (specs/003-painel-verti). O repositório é público:
// nenhum nome de grupo, obra, cliente, fornecedor ou pessoa real entra aqui. Quando a Verti
// publicar dados de verdade, só este arquivo é trocado por um adaptador de leitura.

export const TIPOS = [
  { id: 'obras', nome: 'Obras' },
  { id: 'fornecedores', nome: 'Fornecedores' },
  { id: 'quadros', nome: 'Quadros' },
]

const obra = (letra, resumo, cobertura = 'completa') => ({
  id: letra.toLowerCase(), sigla: letra, tipo: 'obras', area: 'Obras', nome: `Obra ${letra}`, resumo, cobertura,
  quem: 'Engenharia/Obras', participantes: '12 nossos, 2 externos',
})

export const GRUPOS = [
  obra('A', '2 elevadores de carga'),
  obra('B', '1 elevador'),
  obra('C', '1 elevador, embarque em trânsito', 'parcial'),
  obra('D', 'Obra nova, ainda sem cadastro'),
  obra('E', '2 elevadores'),
  obra('F', '2 escadas rolantes'),
  obra('G', '4 elevadores'),
  obra('H', 'Modernização', 'divergente'),
  obra('I', '3 elevadores', 'indisponivel'),
  {
    id: 'x', sigla: 'X', tipo: 'fornecedores', area: 'Importação', nome: 'Fornecedor X', resumo: 'Cotação e projeto, em inglês',
    cobertura: 'completa', quem: 'Engenharia (técnico) e Direção (comercial)', participantes: '6 nossos, 2 externos',
  },
  {
    id: 'q', sigla: 'Q', tipo: 'quadros', area: 'Produção', nome: 'Montagem de Quadro', resumo: 'Produção de quadros de comando',
    cobertura: 'completa', quem: 'Não definido', participantes: '6 nossos, 2 externos',
  },
]

export const PESSOA_DEMO = 'Ana Exemplo'

const m = (autor, texto, quando, nosso = false) => ({ autor, texto, quando, nosso })

// lado: 'nos' | 'externo' | 'resolvido' · atribuicao: oficial | sugerida | desconhecida
export const PEDIDOS = [
  { id: 1, grupo: 'a', min: 1860, assunto: 'Documentação', titulo: 'Enviar a ART da instalação', lado: 'nos', responsavel: 'Ana Exemplo', atribuicao: 'sugerida', prometido: true,
    mensagens: [m('Gestor', 'A ART já foi enviada?', 'ter 09:10'), m('Ana Exemplo', 'Vou verificar e retorno.', 'ter 09:40 · respondeu em 30 min · só reconhecimento, o pedido segue aberto', true)] },
  { id: 2, grupo: 'a', min: 190, assunto: 'Situação no local', titulo: 'A obra pode receber o material?', lado: 'nos', responsavel: null, atribuicao: 'desconhecida',
    mensagens: [m('Gestor', 'O local já pode receber o material?', 'sex 14:20')] },
  { id: 3, grupo: 'f', min: 900, assunto: 'Situação no local', titulo: 'Data de término da viga', lado: 'externo', responsavel: 'Montadora terceirizada', atribuicao: 'sugerida',
    mensagens: [m('Ana Exemplo', 'Quando a viga fica pronta?', 'qui 16:05', true)] },
  { id: 4, grupo: 'b', min: 0, assunto: 'Logística', titulo: 'Previsão de chegada do embarque', lado: 'resolvido', responsavel: 'Carla Exemplo', atribuicao: 'oficial',
    mensagens: [m('Gestor', 'Qual a previsão de chegada do navio?', 'qua 10:00'), m('Carla Exemplo', 'Chega dia 5.', 'qua 10:12 · respondeu em 12 min', true)],
    verificacao: { veredito: 'contradita', dito: 'Dia 5', consta: 'Dia 15', fonte: 'O sistema registra chegada no dia 15.' } },
  { id: 5, grupo: 'g', min: 420, assunto: 'Atualizar o sistema', titulo: 'Lançar a vistoria no sistema', lado: 'nos', responsavel: 'Diego Modelo', atribuicao: 'sugerida',
    mensagens: [m('Gestor', 'Podem lançar a vistoria de ontem?', 'sex 11:30')] },
  { id: 6, grupo: 'd', min: 2400, assunto: 'Atualizar o sistema', titulo: 'Cadastrar a obra no sistema', lado: 'nos', responsavel: null, atribuicao: 'desconhecida',
    mensagens: [m('Gestor', 'Essa obra precisa ser cadastrada.', 'seg 10:00')] },
  { id: 8, grupo: 'c', min: 0, assunto: 'Logística', titulo: 'Quantidade de volumes da carga', lado: 'resolvido', responsavel: 'Bruno Exemplo', atribuicao: 'oficial',
    mensagens: [m('Gestor', 'Quantos volumes vêm?', 'ter 08:30'), m('Bruno Exemplo', 'São 14 volumes.', 'ter 08:48 · respondeu em 18 min', true)],
    verificacao: { veredito: 'corroborada', dito: '14 volumes', consta: '14 volumes', fonte: 'O embarque registra 14 volumes.' } },
  { id: 9, grupo: 'e', min: 0, assunto: 'Situação no local', titulo: 'A infiltração no poço foi resolvida?', lado: 'resolvido', responsavel: 'Bruno Exemplo', atribuicao: 'sugerida',
    mensagens: [m('Gestor', 'A infiltração foi resolvida?', 'qua 14:00'), m('Bruno Exemplo', 'Sim, resolvido ontem.', 'qua 15:10 · respondeu em 1 h 10 min', true)],
    verificacao: { veredito: 'nao_verificavel', dito: 'Resolvido', consta: 'Sem registro', fonte: 'O que não foi lançado no sistema não tem como ser confirmado.' } },
  { id: 10, grupo: 'x', min: 1500, assunto: 'Revisão de desenho', titulo: 'Desenho revisado da cabina', lado: 'externo', responsavel: 'Fornecedor X', atribuicao: 'sugerida', prometido: true,
    mensagens: [m('Ana Exemplo', 'Please send the revised car drawing.', 'qua 22:00', true), m('Fornecedor X', 'We will send it soon.', 'qua 22:15 · respondeu em 15 min · só reconhecimento, o pedido segue aberto')] },
  { id: 11, grupo: 'x', min: 300, assunto: 'Confirmação de especificação', titulo: 'Confirmar a tensão do motor', lado: 'nos', responsavel: 'Elisa Teste', atribuicao: 'sugerida',
    mensagens: [m('Fornecedor X', 'Please confirm the motor voltage.', 'qui 23:00')] },
  { id: 13, grupo: 'q', min: 240, assunto: 'Produção', titulo: 'Confirmar o quadro a montar', lado: 'nos', responsavel: null, atribuicao: 'desconhecida',
    mensagens: [m('Produção', 'Qual quadro montamos primeiro?', 'sex 10:00')] },
]

// Conferências por pessoa (o resto da tela Equipe é calculado a partir de RESPOSTAS).
export const CONFERENCIAS = {
  'Ana Exemplo': { corroboradas: 9, contraditas: 1, naoVerificaveis: 4 },
  'Bruno Exemplo': { corroboradas: 8, contraditas: 0, naoVerificaveis: 3 },
  'Carla Exemplo': { corroboradas: 4, contraditas: 1, naoVerificaveis: 2 },
  'Diego Modelo': { corroboradas: 3, contraditas: 0, naoVerificaveis: 1 },
  'Elisa Teste': { corroboradas: 5, contraditas: 1, naoVerificaveis: 3 },
}

// Eventos de resposta inventados, sempre iguais (gerador com semente): 28 dias,
// `ha` = dias atrás (hoje é uma sexta), `dia` 0=segunda, `hora` = quando o pedido chegou.
function gerarRespostas() {
  let semente = 7
  const sorteio = () => (semente = (semente * 48271) % 2147483647) / 2147483647
  const obras = ['Ana Exemplo', 'Bruno Exemplo', 'Carla Exemplo', 'Diego Modelo']
  const horas = [8, 9, 9, 10, 10, 11, 11, 12, 13, 14, 14, 15, 16, 16, 17, 18]
  const eventos = []
  GRUPOS.filter(g => g.cobertura !== 'indisponivel').forEach((g, i) => {
    const pessoas = g.tipo === 'fornecedores' ? ['Elisa Teste', 'Ana Exemplo'] : g.tipo === 'quadros' ? ['Diego Modelo'] : obras
    for (let ha = 0; ha < 28; ha++) {
      const dia = (((4 - ha) % 7) + 7) % 7
      const quantos = dia > 4 ? (sorteio() > 0.85 ? 1 : 0) : Math.floor(sorteio() * 2.4)
      for (let n = 0; n < quantos; n++) {
        const lento = g.tipo === 'fornecedores' ? 3 : 1 + (i % 3) * 0.4
        eventos.push({
          grupo: g.id, pessoa: pessoas[Math.floor(sorteio() * pessoas.length)], ha, dia,
          hora: horas[Math.floor(sorteio() * horas.length)], min: Math.round(4 + sorteio() ** 3 * 320 * lento),
        })
      }
    }
  })
  return eventos
}
export const RESPOSTAS = gerarRespostas()
