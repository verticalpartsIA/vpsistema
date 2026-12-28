# Plano

## Caminho dos dados
Os relatórios moram no banco do VP HUB (esquema `verti_historico`, fechado à API). O portal não ganha chave do HUB:

1. A tela manda o login da pessoa para a função `verti-relatorios`, publicada **no projeto do HUB**.
2. A função pergunta ao vpsistema, com esse mesmo login, se a pessoa pode (`verti_pode_ver`, no Postgres).
3. Só com "sim" ela lê, em transação somente leitura, o último relatório de cada grupo ativo e devolve.

É o desenho já usado em `vpsistema-sync` (o HUB pergunta ao vpsistema). Não há segredo novo.

**Alternativas descartadas:** chave do HUB no portal ou no site (no site, chave vira pública); copiar os relatórios para o banco do vpsistema (duas cópias de dado sensível e mais uma rotina para falhar).

## Arquivos
- `supabase/migrations/20261228100000_verti_pode_ver.sql`: regra de quem pode ver (projeto do vpsistema).
- `supabase/functions-hub/verti-relatorios/`: função do HUB, em pasta separada para não ser publicada no projeto errado.
- `src/lib/vertiRelatorios.js`: regras puras. `src/lib/vertiApi.js`: busca. `src/pages/verti/Resumo.jsx`: tela.

## Limites conhecidos
- A situação dos compromissos é a do dia do relatório; resposta dada depois aparece no relatório seguinte.
- Relatório escrito pela Verti não traz a lista de compromissos; nesse caso vale a agenda oficial do grupo.

## Para entrar no ar (cada passo espera "Confirmo")
1. Aplicar a migration no projeto do vpsistema.
2. Publicar `verti-relatorios` no projeto do HUB, com `verify_jwt = false`.
3. Merge do PR (publica o site em cerca de 2 minutos).
4. Entrar com login real e 2FA, conferir a tela e, com um usuário sem poderes plenos, conferir que ela não abre.

Nesta ordem, nada quebra entre um passo e outro. Para desfazer: reverter o PR e apagar a função do HUB.
