-- =====================================================================
-- Fase 4 (ajustes): segurança da tabela "gols"
-- =====================================================================
-- 1. O visitante (anon) lia TODAS as colunas de "gols", inclusive
--    "created_by" (o id do login de quem lançou o gol). Isso é dado da
--    diretoria. Agora o visitante só lê as colunas públicas.
-- 2. A checagem de "é da diretoria?" passa a ser a primeira coisa do
--    trigger validar_gol(). Antes, alguém logado sem perfil ainda rodava
--    o trigger (e travava o jogo) até o RLS recusar no fim.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Visitante: só as colunas públicas
-- ---------------------------------------------------------------------
-- "grant select (colunas...)" libera só aquelas colunas. Se alguém pedir
-- created_by pela API como visitante, recebe "permission denied".
revoke select on public.gols from anon;
grant select (id, jogo_id, membro_id, tipo, minuto, created_at)
  on public.gols to anon;


-- ---------------------------------------------------------------------
-- 2. Trigger: recusa logo quem não é da diretoria
-- ---------------------------------------------------------------------
-- Mesma função da migration 0005, com a checagem nova no começo.
-- 42501 é o código padrão de "sem permissão" do Postgres.
create or replace function public.validar_gol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_gols_pro int;
  v_lancados int;
begin
  if not public.eh_diretoria() then
    raise exception 'Você não tem permissão para lançar gols.'
      using errcode = '42501';
  end if;

  select status, gols_pro
    into v_status, v_gols_pro
    from public.jogos
   where id = new.jogo_id
     for update;

  if v_status is distinct from 'realizado' then
    raise exception 'A súmula só aceita gols em jogo realizado (com placar).';
  end if;

  select count(*) into v_lancados
    from public.gols
   where jogo_id = new.jogo_id;

  if v_lancados >= coalesce(v_gols_pro, 0) then
    raise exception 'Todos os % gols do TEF já foram lançados. Para lançar mais, corrija o placar do jogo.',
      coalesce(v_gols_pro, 0);
  end if;

  return new;
end;
$$;

-- "create or replace" mantém as permissões, mas reforça: ninguém chama pela API.
revoke execute on function public.validar_gol() from public, anon, authenticated;
