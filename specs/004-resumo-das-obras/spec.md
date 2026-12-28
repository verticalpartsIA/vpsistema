# Especificação: resumo das obras no Painel Verti

Pedido de 28/12/2026: ver em `/verti` o resumo diário de todos os grupos de obra, em vez de abrir grupo por grupo no WhatsApp.

## Objetivo
Uma tela só, com o último relatório de cada grupo de obra: problemas, prazos vencidos ou para hoje, e perguntas em aberto.

## Requisitos
- [FR01] `/verti` abre em "Resumo das obras", com os relatórios reais. As telas da spec 003 continuam, separadas e marcadas como demonstração.
- [FR02] Um cartão por grupo de obra ativo. Obra com novidade vem primeiro; depois, a que tem mais prazos vencidos.
- [FR03] A data do relatório aparece em todo cartão, em destaque quando já deveria haver um mais novo. "Rascunho" indica texto ainda não postado no grupo.
- [FR04] Grupo sem relatório aparece como "sem relatório", nunca como "em dia".
- [FR05] No mesmo dia, o texto postado no grupo vale mais que o rascunho.
- [FR06] Prazo contado até hoje, no fuso de São Paulo. Texto sem data ("2ª quinzena") não vira atraso.
- [FR07] O que a tela não reconhecer no texto continua no "Texto completo do relatório".
- [FR08] Só poderes plenos com cadastro ativo leem os relatórios, e quem decide é o banco.
- [FR09] Nada real no repositório, que é público, nem guardado no navegador.

## Fora do escopo
Postar no WhatsApp, alterar relatório, marcar compromisso como resolvido, histórico por data, abrir a outras pessoas, trocar as telas de demonstração.

## Cenários de aceitação
- Dado alguém sem poderes plenos, quando chama a função direto, então recebe 403 e nenhum dado.
- Dado um login vencido, quando a tela busca os relatórios, então pede para entrar de novo.
- Dado um relatório de sexta, quando é segunda de manhã, então não aparece como atrasado.
