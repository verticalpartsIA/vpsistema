# Análise

- Regra 4 (nasce fechado) e regra 5 (permissão no banco): atendidas por `verti_pode_ver`; a guarda em `App.jsx` é só da tela.
- Regra 9 (sem credencial no repositório): a única chave no código é a pública (anon), que já está em `src/lib/supabase.js`.
- Login, 2FA, sessão, `module_permissions` e triggers existentes: intocados.
- Sem dependência nova no `package.json`. Testes com `node:test`.
- Lint continua sem configuração no repositório; não foi executado.
