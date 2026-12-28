# Especificação: Relatórios por obra e Calendário

Pedido de 28/12/2026: uma tela de relatórios por obra e uma tela com o calendário do passado, do presente e do futuro.

## Objetivo
Acompanhar uma obra do começo ao fim, e ver em um lugar só as datas de todas, sem abrir o WhatsApp nem procurar no HUB.

## Requisitos
- [FR01] **Relatórios por obra**: escolher a obra e ler os relatórios dia a dia, do mais recente ao mais antigo, com o que foi postado separado do rascunho.
- [FR02] Ao lado, a ficha da obra: equipamentos, etapa, avanço da montagem, início e término, datas mais próximas e o diário que a Verti mantém.
- [FR03] **Calendário**: o mês, com navegação, e as listas do que passou sem confirmação, do que é para hoje e do que vem pela frente. Filtros por obra e por tipo.
- [FR03a] No computador, o mês inteiro (até 6 semanas) cabe na janela sem rolar, com 1366 px de largura ou mais. Cada dia mostra os eventos que couberem e diz quantos faltam; ao escolher o dia, todos aparecem ao lado do mês.
- [FR04] Cada data mostra a fonte. Quando duas fontes divergem, as duas aparecem com o aviso.
- [FR05] Data que falta é dita: a tela lista por obra o que não tem data, para o calendário vazio não parecer tranquilidade.
- [FR06] Data com ano absurdo não entra no mês: vai para a lista a corrigir no HUB.
- [FR07] Data prevista que passou sem registro da data real aparece como "passou sem confirmação". Cobrança vencida do grupo fica à parte, porque tem tela própria; o prazo vencido que só está no diário continua no calendário.
- [FR08] Nenhum valor em dinheiro nos relatórios, no diário e nas cobranças. Os dados pessoais seguem ocultos como na spec 005.
- [FR09] Mesma permissão da spec 004, decidida no banco (`verti_pode_ver`). Nada real no repositório nem guardado no navegador.

## O que cada data quer dizer
| Data | Fonte |
|---|---|
| Início e término da instalação, material na obra, ART e alvarás | Cadastro do equipamento no HUB (`equipamentos_obra`) |
| Etapas da montagem | Checklist do montador (`acompanhamento_obra_status.concluido_em`) |
| Diário do montador | Diário de obra (`acompanhamento_obra_lancamentos`) |
| Vistorias | `vistorias_atividades` |
| Saída, chegada e entrega de navio | Importação (`embarques_importacao`) e rastreio (`embarques`), só dos embarques que o contexto diário da Verti liga à obra |
| Cobranças | Lista de cobranças do último relatório |
| Prazos do diário | Tabela "Compromissos" do diário da obra, só linha com data exata |
| Feriados | `calendario_feriados`, nacionais |

## Fora do escopo
Criar ou mudar datas pela tela, ler datas soltas no texto das conversas, exportar.

## Cenários de aceitação
- Dado alguém sem poderes plenos, quando pede `?obra` ou `?calendario` direto à função, então recebe 403 e o banco não é consultado.
- Dado um navio com chegadas diferentes na Importação e no rastreio, então o calendário mostra as duas, cada uma citando a outra.
- Dado um elevador sem previsão no HUB, então a obra aparece em "Datas que faltam".
