# Plano técnico: Novo visual da tela de login

Base: [spec.md](spec.md), [clarify.md](clarify.md) e o rascunho `prototipos/login-v3.html` (referência
visual, não é copiado como está). Ramo: `feat/novo-visual-login`, a partir da `main`.

## Escopo técnico

| Área | Muda? |
|---|---|
| Frontend | Sim |
| Banco / migrations / RLS | Não (por isso não há `data-model.md`) |
| Edge Functions | Não |
| Sync com satélites | Não |
| Dependências novas | Nenhuma |
| `research.md` | Não há pesquisa externa |

## Frontend

### Arquivos

| Arquivo | Papel |
|---|---|
| `src/pages/Login.jsx` | Continua sendo a página: estado, chamadas ao servidor e telas |
| `src/pages/login/CartaoVidro.jsx` | Fundo, cartão chanfrado, luzes, inclinação e troca de telas |
| `src/pages/login/GradeCodigo.jsx` | Códigos de 6 dígitos: digitação, colagem, erro, fusão e partículas |
| `src/pages/login/BotaoEnvio.jsx` | Estados parado, trabalhando e confirmado |
| `src/pages/login/login.css` | Estilos e animações, todos sob a classe raiz `.vp-login` |
| `src/lib/loginRespostas.js` | Função pura que classifica a resposta do servidor |
| `src/lib/__tests__/loginRespostas.test.mjs` | Testes no padrão `node:test` do repositório |

`App.jsx` não muda: `<Login notice={...} />` mantém o mesmo contrato.

### Regras de conversão do rascunho

- Sem Tailwind por CDN e sem manipular a página direto: React com estado, refs e efeitos.
- Temporizadores, observador de tamanho e eventos de mouse são desfeitos ao sair da tela.
- Fontes: só a Montserrat já carregada em `index.html` (Inter como reserva). Nenhum link novo, então
  os textos corridos ficam um pouco diferentes do rascunho.
- Saem as simulações: espera fixa de 1,6 s, `000000`, avisos "Simulação".

### Respostas do servidor

`loginRespostas.js` devolve um destes resultados, a partir do status HTTP e do corpo:

| Resultado | Quando | O que a tela faz |
|---|---|---|
| `ok` | passo aceito | confirmação e avanço |
| `recusado` | 400 ou 401 | grade vermelha, limpa, aceita nova digitação |
| `bloqueado` | 429 | sem nova digitação; mostra a mensagem e o caminho para pedir outro código |
| `falha` | qualquer outro status (403, 409, 500, 502), rede ou resposta ilegível | avisa o problema, mantém o digitado e oferece "Tentar de novo" |

Mensagens: em `bloqueado` e `falha`, o texto do servidor. Em `recusado`, texto da própria tela
("Código inválido ou expirado. Confira e digite novamente, ou peça um novo."), porque o texto atual
do servidor manda entrar de novo, o que contradiz o FR14. O servidor não muda.

### Fluxo e tempos

- **Entrar:** `login-start`. `code` → "Código enviado!" e troca de tela. `session` → "Tudo certo!" e
  abre a sessão. `legacy` → segue em "Verificando..." e usa o `legacyLogin` atual, sem confirmação
  antecipada. A checagem de conta desativada fica como está.
- **Código do WhatsApp:** `login-verify`. Traços e luzes aparecem enquanto o servidor confere. Com
  `ok`, os tokens ficam só em memória, rodam fusão, ✓ e partículas, e a sessão é aberta 1,5 s depois
  (0,5 s com movimento reduzido), por temporizador (nunca por evento de animação). Se
  `setSession` falhar, volta ao login com a mensagem atual.
- **Reenviar:** chama `login-start` de novo (a senha continua em memória), limpa a grade e reinicia a
  contagem de 30 s. Recusa ou falha mostram a mensagem e mantêm a tela; `session` entra no portal;
  `legacy` segue o login direto.
- **Recuperação:** `reset-start` (sempre "Pedido enviado!") → duas grades → as duas confirmações em
  paralelo. Qualquer `bloqueado` prevalece; depois `falha`; depois `recusado`, só na grade errada →
  `reset-complete` → login.
- **Desistência:** cada envio recebe um número de pedido. Voltar ou sair invalida o número, e a
  resposta atrasada é ignorada (inclusive antes de abrir sessão ou chamar `legacyLogin`).

### Acessibilidade, celular e desempenho

- `prefers-reduced-motion`: troca de telas imediata, sem inclinação, luzes paradas, sem partículas.
- Celular (`pointer: coarse` ou até 640 px): desfoque menor e 16 partículas em vez de 44.
- Campos com rótulo, erros com `role="alert"`, confirmações com `role="status"`.

### Preservado

`autoComplete="off"` no e-mail e `current-password` na senha; aviso `notice`; `phoneHint`; mínimo de
8 caracteres; resposta genérica da recuperação; sessão só em memória.

## Verificação

1. `node --test src/lib/__tests__/loginRespostas.test.mjs`
2. `npm run build`
3. No navegador local, com o `fetch` da página substituído por respostas falsas, percorrer todos os
   resultados da tabela, os três modos do `login-start`, a desistência no meio do envio, o teclado,
   a colagem, o celular e o movimento reduzido. Nenhuma chamada chega à produção.
4. **Teste manual obrigatório do Gelson** (CLAUDE.md §3), com conta real. O localhost usa o banco de
   produção:
   - [ ] e-mail e senha errados mostram erro;
   - [ ] e-mail e senha certos → código no WhatsApp → entra no portal;
   - [ ] um código errado e, em seguida, o certo;
   - [ ] reenviar código;
   - [ ] recuperação de senha completa (e-mail + WhatsApp + nova senha) e login com a senha nova;
   - [ ] sair e entrar de novo; abrir `/historico` sem sessão e cair nele após o login;
   - [ ] no celular.

## Risco e rollback

- Risco principal: ninguém entrar em sistema nenhum. Sem suíte de ponta a ponta nem gate na CI.
- Merge na `main` só com aprovação explícita na hora, depois do teste manual, e fora do horário de
  pico.
- Rollback: `git revert` do merge na `main`; o deploy automático republica a tela anterior em cerca
  de 2 minutos. Não há banco nem função para desfazer.
- `prototipos/` e a exceção em `.impeccable/config.json` não entram no commit sem pedido.
