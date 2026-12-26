# Plano

- Rota `/verti` no roteador próprio (`src/lib/router.js`), com subrotas como `/eventos`.
- Guarda em `src/App.jsx`: `power_level = 'plenos'`. É guarda de tela sobre **dados fictícios**; quando houver dado real, a permissão precisa ser garantida no banco (regra permanente 5 do CLAUDE.md) antes de abrir a mais alguém.
- Tema claro próprio em `src/pages/verti/ui.jsx`.
- Regras puras em `src/lib/vertiMetricas.js`; dados em `src/lib/vertiDados.js` (único arquivo a trocar por um adaptador no futuro).
- Sem banco, sem variável de ambiente, sem dependência nova; login e sessão intocados.
- O repositório é público: só nomes e números inventados.
