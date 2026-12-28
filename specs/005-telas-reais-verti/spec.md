# Especificação: Aguardando resposta, Conversas e Grupos com dados reais

Pedido de 28/12/2026: trocar os dados fictícios do menu do Painel Verti pelos reais do VP HUB e tirar do menu o que ainda é exemplo.

## Objetivo
Ver, sem abrir o WhatsApp, quem está devendo resposta em todas as obras, o que foi conversado em cada grupo e quais grupos estão parados.

## Requisitos
- [FR01] **Aguardando resposta**: uma fila com as cobranças abertas de todas as obras, com responsável, prazo e dias de espera. Quem espera há mais tempo vem primeiro. Filtros por pessoa, obra e prazo.
- [FR02] A cobrança fica aberta até alguém confirmar. O tempo é em dias corridos, desde a primeira cobrança.
- [FR03] **Conversas**: as mensagens de um grupo por vez, da mais antiga à mais recente, com as cobranças ao lado e busca no texto. Foto, vídeo e arquivo aparecem como marca, porque não ficam guardados.
- [FR04] **Grupos**: pessoas, gestores, última conversa e grupos parados (mais de 7 dias sem conversa da equipe). Gestor que não está na lista do grupo é apontado.
- [FR05] Falta de dado não vira zero nem "em dia": grupo sem lista de cobranças ou de pessoas diz isso.
- [FR06] "Visão geral", "Verificação" e "Equipe" saem do menu e perdem a rota até terem dado real. O código fica.
- [FR07] Telefone, CPF, RG, CNH, placa, e-mail, cartão de contato e ficha pessoal de ajudante são ocultados no servidor.
- [FR08] Mesma permissão da spec 004: poderes plenos com cadastro ativo, decidida no banco (`verti_pode_ver`).
- [FR09] Nada real no repositório, que é público, nem guardado no navegador.

## Fora do escopo
Responder ou marcar cobrança como resolvida pela tela, guardar fotos, abrir a outras pessoas, tempo de resposta por pessoa.

## Cenários de aceitação
- Dado alguém sem poderes plenos, quando pede uma conversa direto à função, então recebe 403 e nenhuma mensagem.
- Dado um grupo sem relatório, quando a pessoa abre Grupos, então vê um traço em cobranças, e não zero.
- Dada uma mensagem com CPF e telefone, quando ela chega à tela, então os dois já vieram ocultos.
