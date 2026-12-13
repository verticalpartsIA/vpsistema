# VP Requisições: avisos de WhatsApp — regras atuais e mudanças de 04 a 13/12/2026

> **Executado por: Claude_VPS** — a sessão do Claude Code que roda dentro do VPS da VerticalParts.
> Todas as mudanças abaixo foram feitas pela Claude_VPS, **cada uma depois do "Confirmo" do Gelson** na conversa.
> Este repositório é público: aqui não há telefones, e-mails, chaves nem dados de clientes.

Este documento atualiza a seção 2 do [inventário](01-inventario.md) (levantamento de 09/10/2026) para o VP Requisições
(repo `003_requisicoes`). O Hub fica para um documento próprio.

## 1. Resumo do que mudou

| Data | O que | Por quê | Onde | Executado por |
|---|---|---|---|---|
| 04/12 | Lembrete de ciência/aprovação parada há 4h (até 3, a cada 4h, seg–sex 8h–18h) | Ciência e aprovação ficavam esquecidas | migração `040` (003) | outra sessão Claude |
| 07–08/12 | **Fila de WhatsApp lida pelo VPS** para os lembretes e para o aviso de prazo vencido | O banco do Supabase não alcança a Evolution do VPS: os lembretes da `040` e o aviso de prazo (`035`) **nunca chegaram**, embora o log dissesse "sent" | migração `041`, PR #145 (003); serviço `vpreq-lembretes` no VPS | **Claude_VPS** |
| 13/12 | "Tem compra aprovada" só para quem compra no VP Requisições | Ia também para dois administradores que não compram por aqui | dados (`user_roles`), sem migração | **Claude_VPS** |
| 13/12 | Lembretes e aviso de prazo vencido **não saem em feriado** | Pedido do Gelson | migração `042`, PR #146 (003); `vpreq-lembretes` | **Claude_VPS** |
| 13/12 | Textos de aprovação revistos e correção de preço sem aviso ao requisitante | Decisão do Gelson (seção 4) | PR #147 (003) | **Claude_VPS** |

## 2. Como os avisos saem hoje

Dois caminhos:

1. **Avisos de tela (17 tipos)** — saem quando alguém usa o botão no site (criar, dar ciência, finalizar cotação,
   aprovar, registrar compra, registrar recebimento). O servidor do site envia direto pela Evolution (instância `pv360`)
   e grava `whatsapp_notification_log`. Mudança de etapa feita por fora do site (direto no banco ou por outro sistema)
   **não gera aviso**.
2. **Avisos por horário (3 tipos)** — o banco decide (pg_cron) e grava em `public.whatsapp_outbox`. O serviço
   `vpreq-lembretes` no VPS lê a fila a cada minuto (`outbox_claim`), envia pela Evolution local e devolve o resultado
   real (`outbox_result`), que vai para o log (`sent` com o código HTTP, ou `error` com o motivo). Até 3 tentativas;
   mensagem com mais de 2 h na fila expira. Falha seguida avisa o Gelson pelo Telegram.

```
pg_cron (Supabase) ──grava──▶ whatsapp_outbox ◀──lê a cada 1 min── vpreq-lembretes (VPS) ──▶ Evolution ──▶ WhatsApp
                                                                         │
                                                         resultado real ─┴─▶ whatsapp_notification_log
```

**Feriados:** `public.feriados` é uma cópia da tabela `calendario_feriados` do VP HUB (`ativo` e `bloqueia_envio`,
a mesma fonte do gi-avisos). O `vpreq-lembretes` atualiza a cópia ao iniciar e a cada 6 h
(`public.feriados_sincronizar`, só `service_role`; lista vazia ou inválida não apaga nada). Se a leitura falhar,
vale a última cópia. Só o calendário de **envio** muda; as metas de prazo continuam em horas corridas.

## 3. Regras atuais (13/12/2026)

### 3.1 Avisos de tela

| Código no log | Quando | Quem recebe | Texto (resumo) |
|---|---|---|---|
| `LIDER_CIENCIA` | requisição criada (M1–M6) | aprovador designado no perfil, senão gestores do departamento | "Você tem um pedido *X* … aguardando sua ciência" + link |
| `REQUISITANTE_CRIADA` | idem | requisitante (se não for o próprio líder) | "Sua requisição *X* foi criada…" |
| `COMPRADOR_COTAR` | ciência dada, ou reenvio após reprovação/devolução | papel `cotador` | "Tem cotação pra você fazer: pedido *X*" + link |
| `REQUISITANTE_CIENCIA_OK` | ciência dada | requisitante | "…aprovada pelo seu gestor e já está em cotação" |
| `REQUISITANTE_REPROVADO_GESTOR` | gestor reprova | requisitante | "…reprovada pelo seu gestor", com motivo |
| `REQUISITANTE_DEVOLVIDO_INFO` | cotador devolve por falta de informação | requisitante | "…devolvida pelo comprador", com motivo e link |
| `APROVACAO_PENDENTE` | cotação finalizada ou preço corrigido | papel `aprovador` do nível do valor: até R$ 1.500 = N1; até R$ 3.500 = N2; acima = N3 | "Aprovação pendente: ticket *X* (Nível N)" + link de 1 toque (24 h, uso único) |
| `REQUISITANTE_COTADO` | cotação finalizada (**não** na correção de preço) | requisitante | "…foi cotada e está aguardando aprovação" |
| `COMPRA_APROVADA` | aprovação total ou parcial | papel `comprador` | "✅ Compra aprovada — ticket *X*", solicitante e **lista dos itens aprovados** (código, descrição, quantidade, fornecedor; até 15) + link |
| `REQUISITANTE_APROVADO_FINANCEIRO` | aprovação total | requisitante | "Seu pedido *X* foi aprovado. ✅" |
| `REQUISITANTE_APROVADO_PARCIAL` | aprovação parcial | requisitante | "Seu pedido *X* foi aprovado *parcialmente*", itens reprovados e motivo |
| `REQUISITANTE_REPROVADO_FINANCEIRO` | reprovação | requisitante | "Seu pedido *X* foi reprovado", com motivo |
| `REQUISITANTE_COMPRADO` | compra registrada | requisitante | "…foi comprada! 🛒" |
| `EXPEDICAO_RECEBIMENTO` | material recebido | papel `expedicao` | "📦 Chegou material do pedido *X*" |
| `REQUISITANTE_RECEBIDO` | idem | requisitante (se não for a expedição) | "📦 O material … chegou na expedição" |

Os códigos `REQUISITANTE_APROVADO_FINANCEIRO` e `REQUISITANTE_REPROVADO_FINANCEIRO` mantêm o nome antigo no log, mas o
texto não fala mais em "financeiro" (não é só o financeiro que aprova).

### 3.2 Avisos por horário (fila do VPS)

| Código no log | Quando | Quem recebe | Limites |
|---|---|---|---|
| `LEMBRETE_CIENCIA` | ciência parada há 4 h (verificado a cada 15 min) | líder | até 3, a cada 4 h; ignora parada há mais de 7 dias; seg–sex 8h–18h, sem feriados |
| `LEMBRETE_APROVACAO` | aprovação parada há 4 h | aprovador do nível (link de 1 toque novo) | idem |
| `REQUISITANTE_SLA_VENCIDO` | etapa passou da meta: Gestor 24 h, Cotação 72 h, Aprovação 72 h, Compra 48 h, Recebimento 7 dias (verificado a cada 4 h) | requisitante | 1 por dia por etapa, por até 7 dias depois da meta; seg–sex 8h–18h, sem feriados |

### 3.3 Uma requisição do início ao fim

No caminho normal: **11 mensagens** (antes de 13/12 eram 13). O requisitante recebe 6. Extras só quando algo atrasa
(lembretes, prazo vencido) ou volta (reprovação, devolução, correção de preço).

## 4. Decisões do Gelson (13/12/2026)

1. **Compra aprovada**: avisa só o requisitante e o comprador. Compras nacionais (VP Requisições) são da equipe de
   Compras; as internacionais ficam no VP HUB. O papel `comprador` foi retirado de dois administradores, que não
   perderam acesso (o papel `admin` vê tudo). Duas pessoas de Compras dividem o mesmo WhatsApp: só uma tem o número
   cadastrado, de propósito, para o aparelho não receber cada aviso em dobro.
2. **Comprador precisa saber qual compra foi aprovada**: a mensagem traz o ticket e os itens.
3. **Requisitante**: "Seu pedido *X* foi aprovado", sem dizer quem aprovou.
4. **Correção de preço**: o assunto fica entre comprador e aprovador; o requisitante não é avisado.
5. **Limites de alçada confirmados**: N1 até R$ 1.500, N2 até R$ 3.500 (`settings.tier1_max`/`tier2_max`).
6. **Feriados**: respeitar a tabela do VP HUB.

## 5. Relação com a Central de Eventos (pendente)

A Central recebe uma cópia de cada aviso de prazo vencido (`requisicao.sla_vencida`, via `central_eventos_outbox`) e
tem uma regra de WhatsApp **ativa, mas rodando só em simulação** (30 dias até 11/12: 202 simulados, 104 descartados por
falta de contato). Hoje não há envio em dobro. **Antes de tirar a Central da simulação, desligar essa regra ou o envio
pela fila do VPS**, senão o requisitante recebe o aviso duas vezes. Decisão do Gelson: tratar depois, junto com o
vpsistema.

## 6. Como conferir

- Envios e erros: `whatsapp_notification_log` (por `stage`, `status`, `http_status`, `error_detail`).
- Fila: `whatsapp_outbox` por `status` (`pendente`, `enviando`, `enviado`, `erro`, `expirado`).
- Serviço no VPS: `journalctl -u vpreq-lembretes` (números aparecem mascarados).
- Primeira rodada real da fila (09/12, 8h): 9 lembretes, todos entregues (HTTP 201), nenhum erro.
