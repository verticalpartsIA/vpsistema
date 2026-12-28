# Plano

## Caminho dos dados
A mesma função da spec 004 (`verti-relatorios`, no projeto do HUB), com a mesma permissão e a mesma transação somente leitura:

- `GET` devolve também, por grupo: id, cliente, pessoas, gestores, autores e total de mensagens. Uma leitura alimenta Resumo, Aguardando resposta e Grupos, para os números baterem.
- `GET ?conversa=<id>` devolve as mensagens de um grupo (até 800), só quando a pessoa abre a conversa.

O id é um resumo (`md5`) do endereço do grupo no WhatsApp. `limpeza.ts` troca número por nome conhecido e oculta dado pessoal.

**Alternativa descartada:** outra função só para conversas. Duplicaria a conferência de permissão, que é a parte que não pode divergir.

## Mudança no Resumo das obras
A cobrança da agenda oficial passa a aparecer mesmo em grupo sem relatório. Antes ela sumia.

## Limites conhecidos
- A situação da cobrança é a do último relatório; resposta dada depois aparece no seguinte.
- A ocultação reconhece formatos comuns. Endereço escrito solto e nome de terceiro continuam visíveis.
- A mesma pessoa pode aparecer com nomes diferentes, como estava salva em cada telefone.

## Para entrar no ar (cada passo espera "Confirmo")
1. Instalar os pacotes do projeto e rodar `npm run build`. Parar se falhar.
2. Publicar a nova versão de `verti-relatorios` no projeto do HUB (`verify_jwt = false`). A tela atual continua funcionando com ela.
3. Conferir 401 sem login, nas duas formas de chamar.
4. Merge do PR (publica o site em cerca de 2 minutos).
5. Entrar com login real e abrir as quatro telas.

Para desfazer: reverter o PR e publicar a versão anterior da função.
