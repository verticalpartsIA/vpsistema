# Funções publicadas no projeto do VP HUB

O que está em `supabase/functions/` é publicado no projeto do vpsistema. O que está **aqui** é
publicado no projeto do **VP HUB** (`jxtqwzmpgofwctqajewt`), porque lê o banco de lá. Nunca publique
esta pasta no projeto do vpsistema.

| Função | Para quê | `verify_jwt` |
|---|---|---|
| `verti-relatorios` | Entrega ao Painel Verti (`/verti`) o último relatório, as cobranças e as pessoas de cada grupo de obra e, com `?conversa=<id>`, as mensagens de um grupo. Só leitura. `limpeza.ts` oculta telefone, CPF, RG, CNH, placa e e-mail antes de sair. | `false` (o login é do vpsistema, conferido por `verti_pode_ver`) |

Publicar é passo de produção: descrever e esperar o "Confirmo" antes.
