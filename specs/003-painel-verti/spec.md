# Especificação: Painel Verti (demonstração)

Pedido do Gelson (26/12/2026): telas no portal para acompanhar os grupos de WhatsApp de Obras e de Fornecedores. Nesta etapa, **somente dados fictícios**.

## Objetivo
Ver o que está pendente, com quem está, há quanto tempo, e se o que foi informado confere com a fonte.

## Requisitos
- [FR01] Tela `/verti` com: visão geral, pendências, conversas, verificação, indicadores (futuro) e grupos.
- [FR02] Grupos separados em Obras, Fornecedores e Quadros; cada tela e conversa tem endereço próprio.
- [FR03] "Vou verificar" reconhece o pedido, mas não o encerra.
- [FR04] Sem prazo (SLA): mostra o tempo corrido, sem marcar atraso.
- [FR05] Falta de dado nunca aparece como zero: leitura parcial, fontes divergentes e coleta indisponível são mostradas.
- [FR06] A verificação julga a afirmação (corroborada, contradita, não verificável), não a pessoa.
- [FR07] Indicadores por pessoa são só exemplo, sem ranking nem nota, até decisão própria.
- [FR08] Enquanto for demonstração, só quem tem poderes plenos abre a tela e vê o cartão.

## Fora do escopo
Ler WhatsApp, chamar modelo de IA, banco, Edge Function, envio de mensagem, nomes ou dados reais, merge sem aprovação.

## Cenários de aceitação
- Dado um usuário sem poderes plenos, quando abre `/verti`, então volta para `/inicio`.
- Dado um grupo sem coleta, quando aparece na visão geral, então não é mostrado como "em dia".
- Dado um pedido aberto, quando alguém o marca como resolvido e reabre, então volta a contar como pendência.

## Segunda versão (modelo `projetowhatsapp`, escolha do Gelson)
- [FR09] Visão geral com mediana e percentil 90 da resposta, comparação com os 14 dias anteriores, mediana por dia, distribuição, grupos que mais demoram e mapa de dia e hora de chegada.
- [FR10] "Aguardando resposta" em lista ordenada pela espera, com destaque para "prometido, sem retorno" e visão em colunas.
- [FR11] Equipe (substitui Indicadores): respostas, tempos, grupos, abertas e conferências por pessoa, em ordem alfabética.
- [FR12] Sem eventos, o tempo aparece como "—", nunca zero. Horas corridas.
