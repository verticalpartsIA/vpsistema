# Funções publicadas no projeto do VP HUB

O que está em `supabase/functions/` é publicado no projeto do vpsistema. O que está **aqui** é
publicado no projeto do **VP HUB** (`jxtqwzmpgofwctqajewt`), porque lê o banco de lá. Nunca publique
esta pasta no projeto do vpsistema.

| Função | Para quê | `verify_jwt` |
|---|---|---|
| `verti-relatorios` | Entrega ao Painel Verti (`/verti`) o último relatório de cada grupo de obra. Só leitura. | `false` (o login é do vpsistema, conferido por `verti_pode_ver`) |

Publicar é passo de produção: descrever e esperar o "Confirmo" antes.
