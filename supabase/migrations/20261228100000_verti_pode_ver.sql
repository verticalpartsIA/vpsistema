-- Painel Verti com dado real (pedido de 28/12/2026): os relatórios dos
-- grupos trazem nomes da equipe e assuntos de clientes, e moram no banco do HUB.
-- Regra permanente 5: quem pode ver é decidido aqui, no banco, e não na tela.
-- A função do HUB que entrega os relatórios repassa o login da pessoa e pergunta
-- a esta função se pode. Hoje: só poderes plenos com cadastro ativo. Para abrir a
-- mais alguém no futuro, muda-se só esta função, por decisão registrada.

create or replace function public.verti_pode_ver()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and power_level = 'plenos' and is_active is true
  )
$$;

revoke all on function public.verti_pode_ver() from public, anon;
grant execute on function public.verti_pode_ver() to authenticated;
