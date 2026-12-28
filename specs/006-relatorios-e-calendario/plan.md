# Plano

## Caminho dos dados
A mesma função `verti-relatorios`, com a mesma permissão e a mesma transação somente leitura. Duas formas novas de chamar:

- `GET ?obra=<id>`: relatórios e rascunhos de todos os dias (até 250 dias), ficha e datas de uma obra.
- `GET ?calendario=1`: datas de todas as obras.

As duas usam a mesma consulta (`datas.ts`), para a ficha e o calendário nunca discordarem. As regras de "aconteceu, hoje, previsto, passou" ficam em `src/lib/vertiCalendario.js`, com testes. Sem migration, sem biblioteca nova de calendário.

## Ligação entre grupo e obra
Pelo código da obra no cadastro do grupo e pelo contexto diário da Verti. Embarque só pelo contexto. Nada é ligado por semelhança de nome.

## Mudanças nas telas atuais
- Valores em dinheiro passam a ser ocultados também em Resumo das obras e nas cobranças.
- O itálico do WhatsApp (`_assim_`) aparece como itálico.

## Limites conhecidos
- O histórico de relatórios começa em 21/12/2026.
- Data combinada só na conversa não entra no calendário.
- A tabela do diário é texto livre: se o formato mudar, a linha some do calendário e continua no diário completo.

## Para entrar no ar (cada passo espera "Confirmo")
1. Instalar os pacotes do projeto e rodar `npm run build`. Parar se falhar.
2. Publicar a nova versão de `verti-relatorios` (`index.ts`, `datas.ts`, `limpeza.ts`) no projeto do HUB (`verify_jwt = false`). As telas atuais continuam funcionando com ela.
3. Conferir 401 sem login em `?obra` e `?calendario`.
4. Merge do PR (publica o site em cerca de 2 minutos).
5. Entrar com login real e abrir as telas.

Para desfazer: reverter o PR e publicar a versão anterior da função.
