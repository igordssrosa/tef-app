-- =====================================================================
-- Fase 1 (correção): permissões da tabela perfis para quem está logado
-- =====================================================================
-- No Postgres existem DUAS camadas de segurança:
--
-- 1. GRANT  → "este papel pode usar esta tabela?" (porta da tabela)
-- 2. RLS    → "quais LINHAS ele pode ver/alterar?" (as policies)
--
-- Projetos novos do Supabase não dão GRANT automático nas tabelas novas.
-- Sem o GRANT, o usuário logado ("authenticated") recebia
-- "permission denied for table perfis" antes mesmo de chegar no RLS.
--
-- Aqui abrimos a porta só para "authenticated". Quem decide o que cada um
-- vê/altera continuam sendo as policies da migration 0001
-- (cada um lê o próprio perfil; só admin cria/altera/apaga).
-- O visitante ("anon") continua sem nenhum acesso.
-- =====================================================================

grant select, insert, update, delete on public.perfis to authenticated;
