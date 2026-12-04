# Tarefas: Novo visual da tela de login

Base: [plan.md](plan.md). Referência visual: `prototipos/login-v3.html`.

Fases 1 (schema), 2 (edge functions) e 4 (satélites) não se aplicam: nada muda no banco, no
servidor ou no sync.

## Fase 3 — Frontend

- [x] **T001 — Classificar a resposta do servidor** (FR14, FR15, FR16)
  Criar `src/lib/loginRespostas.js` (função pura: status HTTP + corpo → `ok`, `recusado`,
  `bloqueado` ou `falha`, com a mensagem; e a combinação das duas confirmações da recuperação) e
  `src/lib/__tests__/loginRespostas.test.mjs`.
  *Verificar:* `node --test src/lib/__tests__/loginRespostas.test.mjs` passa, cobrindo 200, 400,
  401, 403, 409, 429, 500, 502, sem rede, corpo ilegível e a precedência bloqueado > falha > recusado.

- [x] **T002 — Estilos isolados** (FR01, FR05, FR24)
  Criar `src/pages/login/login.css` com cartão, campos, botão, luzes, peças, códigos e animações,
  tudo sob `.vp-login`, com as regras de movimento reduzido e de celular.
  *Verificar:* todo seletor começa em `.vp-login` (exceto `@keyframes`, com prefixo `vpl-`).

- [x] **T003 — Cartão de vidro** (FR01 a FR05, FR23)
  Criar `src/pages/login/CartaoVidro.jsx`: fundo de faixas, cartão chanfrado, duas luzes,
  inclinação com mouse e troca de telas pelas peças. Limpa temporizadores, observador e eventos.
  *Verificar:* no navegador, cartão centralizado, luzes opostas girando, inclinação só com mouse,
  troca completa; com movimento reduzido, troca imediata.

- [x] **T004 — Botão de envio** (FR06, FR07, FR09)
  Criar `src/pages/login/BotaoEnvio.jsx` com os estados parado, trabalhando e confirmado, e reflexo
  ao passar o mouse.
  *Verificar:* trabalhando não aceita segundo clique; Enter no formulário continua enviando.

- [x] **T005 — Grade de códigos** (FR10 a FR14, FR24)
  Criar `src/pages/login/GradeCodigo.jsx`: uma ou duas grades 3×2, traços, luz nos quadrados, erro
  só na grade recusada, fusão, partículas (16 no celular) e confirmação verde.
  Inclui o estado "Verificando..." com campos travados (FR26).
  *Verificar:* digitar, colar 6 dígitos, preenchimento automático de código, Backspace e setas.

- [x] **T006 — Entrar** (FR06 a FR09, FR19 a FR21)
  Reescrever a tela de entrar em `src/pages/Login.jsx` com as peças novas, tratando `code`,
  `session` e `legacy`, aviso de sessão expirada e número de pedido para ignorar resposta atrasada.
  *Verificar:* com respostas falsas, cada modo mostra a confirmação certa; "Código enviado!" só em
  `code`; sair durante o envio não avança nem chama o login direto.

- [x] **T007 — Código do WhatsApp** (FR11, FR13 a FR17, FR25 a FR27)
  Em `Login.jsx`: conferência automática, `phoneHint`, reenvio com 30 s, voltar, bloqueio, falha
  com "Tentar de novo" e abertura da sessão após a comemoração (temporizador, tokens em memória).
  *Verificar:* com respostas falsas, os quatro resultados; sessão aberta cerca de 1,5 s após o `ok`;
  funciona com a aba em segundo plano.

- [x] **T008 — Recuperação de senha** (FR18, FR22)
  Em `Login.jsx`: pedido com resposta genérica, duas grades confirmadas em paralelo, "Pedir novos
  códigos", nova senha com as validações atuais e volta ao login.
  *Verificar:* com respostas falsas, só uma grade errada, as duas erradas, bloqueio, falha e sucesso
  até voltar ao login.

- [x] **T009 — Limpeza**
  Remover de `Login.jsx` o painel lateral antigo e o que ficou sem uso; conferir que nada do
  rascunho (CDN, `000000`, "Simulação") entrou.
  *Verificar:* busca por `000000` como código simulado, `Simulação` e `cdn.tailwindcss` em `src/`
  não encontra nada.

## Fase 5 — Verificação

- [x] **T010 — Testes e build**
  *Verificar:* teste da T001 e `npm run build` passam.

- [x] **T011 — Navegador com respostas falsas**
  Substituir o `fetch` da página local e percorrer os cenários de aceitação do `spec.md`, em tela
  grande, celular e movimento reduzido; conferir console e que nenhuma chamada saiu para o
  Supabase.
  *Verificar:* registrar o resultado de cada cenário.

- [x] **T012 — Teste manual com conta real (Gelson)** — obrigatório antes do merge (aprovado em 04/12/2026, commit d2520b9)
  - [x] e-mail e senha errados mostram erro e permitem tentar de novo;
  - [x] e-mail e senha certos → "Código enviado!" → código no WhatsApp com o celular parcialmente
        oculto correto;
  - [x] um código errado (grade vermelha, limpa) e em seguida o certo → comemoração → portal;
  - [x] reenviar código após a contagem e entrar com o novo;
  - [x] 5 códigos errados são recusados e a 6ª tentativa bloqueia, mostrando como pedir outro;
  - [x] recuperação: errar só o do WhatsApp, corrigir, definir senha nova e entrar com ela;
  - [x] sair; abrir `/historico` sem sessão e cair nele após o login;
  - [x] recarregar logado e ver o aviso de sessão expirada;
  - [x] repetir a entrada no celular.

## Ordem

T001 → T002 → T003, T004, T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012.
