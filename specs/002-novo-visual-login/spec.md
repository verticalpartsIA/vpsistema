# Especificação: Novo visual da tela de login

Pedido do Gelson em 04/12/2026: levar para a tela oficial o visual e o comportamento aprovados no
rascunho `prototipos/login-v3.html`.

## Contexto e Objetivo

A tela de login é a porta de entrada do vpsistema.com e, por consequência, de todos os sistemas
satélites. O objetivo é dar a ela uma apresentação nova, com a identidade VerticalParts, e deixar
claro para quem entra o que está acontecendo em cada passo (enviando, deu certo, deu errado).

**As regras de acesso não mudam.** Quem entra hoje continua entrando, com os mesmos passos de
segurança.

## Requisitos Funcionais (FR)

### Apresentação

- [FR01]: As telas de entrar, código de acesso, esqueci a senha, códigos de recuperação e nova
  senha usam o mesmo cartão de vidro com cantos chanfrados, sobre fundo escuro de faixas
  metálicas, com o logo VerticalParts, o amarelo da marca e textos em português.
- [FR02]: Duas luzes brancas, em lados opostos, giram continuamente na borda do cartão.
- [FR03]: O cartão inclina acompanhando o ponteiro do mouse e volta ao lugar quando o ponteiro
  sai. Não há inclinação em telas de toque.
- [FR04]: A troca entre telas é feita pela animação das peças dos cantos: viram quadrados, se
  encontram no centro, param um instante, soltam uma onda e voltam aos cantos.
- [FR23]: Em telas grandes, o cartão fica centralizado sobre o fundo; o painel lateral
  "Bem-vindo de volta à VerticalParts" deixa de existir.
- [FR24]: No celular vale uma versão leve: luzes e troca de telas continuam; partículas e
  desfoque são reduzidos.
- [FR25]: No login com código do WhatsApp, a comemoração completa aparece antes da entrada, mesmo
  acrescentando cerca de 1,5 segundo.
- [FR05]: Quem desativou animações no próprio sistema recebe a tela sem os movimentos, sem perder
  nenhuma função. Nesse caso a confirmação aparece parada e a entrada leva cerca de 0,5 segundo.
- [FR26]: Enquanto o servidor confere um código, os campos ficam travados, as luzes e os traços
  seguem visíveis e a tela mostra "Verificando...".
- [FR27]: Se o reenvio do código for recusado ou falhar, a tela mostra o motivo e permanece. Se a
  resposta já for a entrada liberada, a pessoa entra.

### Botões

- [FR06]: Ao acionar um botão principal, ele mostra que está trabalhando enquanto o servidor não
  responde, e não aceita um segundo acionamento.
- [FR07]: Quando o passo dá certo, o botão mostra uma confirmação breve antes de a tela avançar.
- [FR08]: A confirmação sempre corresponde ao que aconteceu de verdade. "Código enviado!" só
  aparece quando um código foi de fato solicitado; conta que entra direto não vê essa frase.
- [FR09]: Quando o passo falha, o botão volta ao normal e a mensagem explica o motivo.

### Telas de código

- [FR10]: Cada código tem 6 dígitos, em grade de 3 em cima e 3 embaixo, lida da esquerda para a
  direita, ligada por traços conforme é preenchida.
- [FR11]: O código é conferido automaticamente quando o último dígito é informado.
- [FR12]: É possível colar o código inteiro, usar o preenchimento automático de código do aparelho,
  apagar e navegar pelo teclado.
- [FR13]: Código aceito: os quadrados se fundem no centro, soltam partículas e viram uma marca de
  confirmação verde.
- [FR14]: Código recusado: a grade fica vermelha, treme, mostra a mensagem de erro, é limpa e
  volta a aceitar digitação.
- [FR15]: Quando não for mais possível tentar de novo (limite de tentativas atingido), a tela não
  convida a digitar outra vez; mostra a mensagem e o caminho para pedir um código novo.
- [FR16]: Falha de comunicação ou do servidor não é apresentada como "código errado".
- [FR17]: Na tela de código de acesso continuam disponíveis o reenvio, com contagem regressiva, e
  a volta para o login. A tela continua informando para qual celular (parcialmente oculto) o
  código foi enviado.
- [FR18]: Na recuperação de senha, os dois códigos (e-mail e WhatsApp) ficam na mesma tela e só
  são conferidos quando os 12 dígitos estiverem preenchidos. Quando só um falhar, a tela indica
  qual.

### O que precisa continuar como hoje

- [FR19]: O e-mail não é preenchido automaticamente na tela de entrar; o gerenciador de senhas
  continua podendo preencher a senha.
- [FR20]: O aviso de "sessão expirada" continua aparecendo para quem voltou ao login sem ter saído.
- [FR21]: Conta desativada continua sendo barrada, com a mesma explicação.
- [FR22]: A nova senha continua exigindo pelo menos 8 caracteres e confirmação igual.

## Regras de Negócio

- **CLAUDE.md §7, regra 1 (2FA no servidor):** mantida. A tela nunca decide se um código ou senha
  está certo; ela só apresenta a resposta do servidor.
- **CLAUDE.md §7, regra 2 (sessão não persistida):** mantida. Não há "lembrar de mim".
- Não há criação de conta nem entrada por Google ou Apple.
- Na recuperação de senha, a resposta ao pedido é sempre genérica ("Pedido enviado!") e nunca
  revela se o e-mail está cadastrado ou tem celular.
- Os limites de tentativas e a validade dos códigos continuam os mesmos. Na recuperação, cada nova
  conferência conta tentativa para os dois códigos, inclusive o que já estava certo.
- Nenhuma animação pode impedir ou perder uma entrada legítima: se a animação não puder rodar
  (aba em segundo plano, aparelho lento), o acesso segue normalmente.
- Voltar ou sair de uma tela durante uma espera não pode fazer a pessoa avançar depois.

## Fora do Escopo (Out of Scope)

- Qualquer mudança nas regras de autenticação, no servidor, no banco ou nas mensagens enviadas
  por e-mail e WhatsApp.
- Primeiro acesso, convite e outras telas fora do fluxo de login e recuperação.
- Visual das telas internas do portal.
- O botão "Voltar ao início" da tela de sucesso do rascunho: no portal real, o sucesso leva para
  dentro do sistema.

## Cenários de Aceitação

- Dado que a conta usa código por WhatsApp, quando informo e-mail e senha corretos, então vejo a
  confirmação de código enviado, a animação de troca e a grade de 6 dígitos.
- Dado que a conta não usa código, quando informo e-mail e senha corretos, então entro no portal
  sem passar pela tela de código.
- Dado que informo e-mail ou senha errados, quando envio, então continuo no login com a mensagem
  de erro e posso tentar de novo.
- Dado que estou na tela de código, quando completo um código correto, então vejo a confirmação e
  entro na tela que eu tinha tentado abrir.
- Dado que estou na tela de código, quando completo um código errado e ainda há tentativas, então a
  grade avisa, limpa e aceita nova digitação.
- Dado que atingi o limite de tentativas, quando o servidor recusa, então não sou convidado a
  digitar de novo e vejo como pedir outro código.
- Dado que pedi recuperação de senha, quando informo os dois códigos corretos, então vou para a
  tela de nova senha e, depois de salvar, volto ao login.
- Dado que só o código do WhatsApp está errado, quando os 12 dígitos são conferidos, então apenas
  essa grade é apontada como errada.
- Dado que cliquei em "Voltar" durante um envio, quando a resposta chega, então permaneço no login.
