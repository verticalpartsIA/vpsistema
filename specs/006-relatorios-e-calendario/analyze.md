# Análise

- Regra 5 (permissão no banco): as duas formas novas passam por `verti_pode_ver` antes de qualquer leitura.
- Regra 9 (sem credencial no repositório): nada novo.
- Login, 2FA, sessão, `module_permissions` e triggers: intocados. Sem migration e sem dependência nova.
- Lint continua sem configuração no repositório; não foi executado.
