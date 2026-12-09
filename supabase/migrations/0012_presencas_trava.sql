-- =====================================================================
-- Fase 9 (ajuste): trava o jogo ao marcar presença
-- =====================================================================
-- Problema raro: um diretor muda o jogo para "agendado" no mesmo
-- instante em que outro marca uma presença. Os dois viam o jogo como
-- estava antes e os dois gravavam: o jogo ficava "agendado" com
-- presença (e aí não dava mais para editá-lo pela tela).
--
-- Solução: "for share" trava a linha do jogo enquanto a presença é
-- gravada. Quem tenta editar o jogo espera a presença terminar (e
-- então o trigger da migration 0011 vê a presença e recusa a edição).
-- Mesma função da 0011, só com o "for share" no select.
-- =====================================================================

create or replace function public.validar_presenca()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if not public.eh_diretoria() then
    raise exception 'Você não tem permissão para marcar presença.'
      using errcode = '42501';
  end if;

  select status into v_status
    from public.jogos
   where id = new.jogo_id
     for share;

  if v_status is distinct from 'realizado' then
    raise exception 'A lista de quem jogou só abre em jogo realizado (com placar).';
  end if;

  return new;
end;
$$;

-- "create or replace" mantém as permissões, mas reforça: ninguém chama pela API.
revoke execute on function public.validar_presenca() from public, anon, authenticated;
