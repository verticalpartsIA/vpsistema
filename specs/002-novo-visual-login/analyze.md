# Análise: Novo visual da tela de login

Cruzamento de `spec.md`, `clarify.md`, `plan.md`, `tasks.md`, `CLAUDE.md` e do código atual
(`App.jsx`, `Login.jsx`, funções de login e recuperação). Nenhuma correção foi aplicada.

## O que está OK

- Sem allow-list, sem permissão nova, sem dado persistido, sem migration e sem impacto em satélite.
- 2FA continua no servidor (§7 regra 1) e a sessão continua só em memória (§7 regra 2).
- Mudança de login tem teste manual explícito (T012), como exige o §3.
- Todo requisito do `spec.md` tem tarefa; nenhuma tarefa fica sem requisito.

## Inconsistências

| # | Achado | Correção proposta |
|---|---|---|
| A1 | A comemoração do rascunho leva cerca de 2,5 s (0,9 s de traços, fusão, confirmação e partículas), mas o combinado no `clarify` é completa em cerca de 1,5 s. Abrindo a sessão em 1,5 s, o ✓ mal apareceria. | Traços e luzes acontecem enquanto o servidor confere; depois do `ok`, fusão + ✓ + partículas cabem em 1,5 s. |
| A2 | O T012 diz que 5 códigos errados bloqueiam. No servidor, os 5 são recusados e o bloqueio aparece na 6ª tentativa. | Corrigir o texto do T012. |
| A3 | A tabela de respostas do plano não cobre 403 (sem celular) e 502 (falha no envio) do `login-start`, nem 409 do `reset-complete`. | Incluir no T001: qualquer outro status com mensagem mostra o texto do servidor, sem limpar o que foi digitado. |

## Lacunas

| # | Achado | Correção proposta |
|---|---|---|
| L1 | Falta definir o que a tela de código mostra enquanto o servidor confere. | Campos travados, luzes girando e o texto "Verificando..." (T005/T007). |
| L2 | O reenvio pode ser recusado (muitas tentativas, falha no envio) ou responder com sessão direta. O T007 não trata. | Mostrar a mensagem do servidor e manter a tela; sessão direta entra no portal. |
| L3 | Com movimento reduzido, não está dito se a espera da comemoração permanece. | Mostrar o ✓ sem movimento e abrir a sessão em cerca de 0,5 s. |

## Riscos

- **R1 — Código vencido parece código errado.** O servidor responde igual para vencido, já usado e
  errado, e vencido não conta tentativa. A pessoa pode insistir sem nunca ser bloqueada. A mensagem
  planejada já sugere pedir um novo; o botão de reenvio precisa ficar visível junto do erro.
- **R2 — Na recuperação, o código certo também gasta tentativa** a cada nova conferência. Quem errar
  muito um dos dois é bloqueado nos dois. Já é assim hoje; a conferência automática não piora.
- **R3 — Provável defeito que já existe (não verificado em execução):** em conta sem 2FA e
  desativada, a tela de login pode ser desmontada assim que a sessão abre, e a explicação "Sua conta
  está desativada" se perde. O FR21 pede "a mesma explicação". Fica fora desta entrega; vale uma
  correção própria depois de confirmado.
- **R4 — Sem teste automatizado de ponta a ponta nem gate na CI.** A defesa é o T011 (respostas
  falsas) mais o T012 (conta real), e o rollback por `git revert`.
