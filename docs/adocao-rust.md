# Adoção gradual de Rust — registro de oportunidades

Intenção (Gelson, 2026-12-04): introduzir Rust aos poucos, aproveitando oportunidades reais.
Este arquivo registra cada oportunidade avaliada e a decisão. Não altera a stack do `CLAUDE.md`
(seção 2) — adotar Rust no vpsistema exige decisão explícita registrada na feature.

## 2026-12-04 — bloqueio "Muitas tentativas" no login (Magda)

**Avaliado:** a correção é de regra de negócio em SQL (`two_factor_start`, limite de códigos por
hora) e eventualmente em edge function Deno/TypeScript. Rust não cabe aqui: o runtime das edge
functions do Supabase é Deno (Rust só entraria via WASM, com custo alto para ganho nenhum) e a
regra vive no Postgres por exigência da regra permanente 5.

**Decisão:** não usar Rust nesta correção.

**Onde Rust faria sentido no futuro (candidatos, a validar):**
- Worker/roteador da Central de Eventos (`docs/eventos/`), se virar gargalo de vazão, como serviço
  separado fora do Supabase.
- Utilitários de CLI/batch (sync em massa com satélites, conferência de integridade), fora do
  caminho crítico de login.
- Regra de ouro: nunca começar por login/sessão/permissões — é o ponto mais crítico da empresa.
