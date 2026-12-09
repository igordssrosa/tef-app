-- =====================================================================
-- Fase 9: presença por jogo ("quem jogou") e assistências
-- =====================================================================
-- Duas novidades:
--
--   1. Assistência: cada gol pode dizer quem deu o passe
--      (gols.assistencia_id). É opcional e só vale em gol "normal"
--      (pênalti, falta e gol contra a favor não têm assistência).
--
--   2. Presença: tabela "presencas", uma linha por jogador que jogou
--      cada partida. É só registro (sem nota, sem desempenho).
--
-- Regras garantidas pelo banco (triggers), não só pela tela:
--   * só a diretoria marca presença, e só em jogo "realizado";
--   * quem faz gol ou dá assistência entra na presença sozinho;
--   * não dá para tirar a presença de quem tem gol/assistência no jogo;
--   * jogo com presenças não pode sair de "realizado".
--
-- Segurança: presença é pública (qualquer um lê), diretoria marca e
-- desmarca. Não existe "editar" presença: ou está marcada ou não está.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Assistência nos gols
-- ---------------------------------------------------------------------
-- Sem cascade: membro com assistência não pode ser apagado (o certo é
-- desativar e manter o histórico), igual ao autor do gol.
alter table public.gols
  add column assistencia_id uuid references public.membros (id);

-- Assistência só em gol normal, e ninguém dá assistência para si mesmo.
alter table public.gols
  add constraint gols_assistencia_valida
  check (
    assistencia_id is null
    or (tipo = 'normal' and assistencia_id <> membro_id)
  );

create index gols_assistencia_idx on public.gols (assistencia_id);

-- A coluna nova é pública: entra na lista de colunas que o visitante lê
-- (ver migration 0006; created_by continua de fora).
grant select (assistencia_id) on public.gols to anon;


-- ---------------------------------------------------------------------
-- 2. Tabela de presenças
-- ---------------------------------------------------------------------
create table public.presencas (
  -- Apagou o jogo? As presenças dele vão junto (cascade).
  jogo_id uuid not null references public.jogos (id) on delete cascade,

  -- Sem cascade: quem tem jogos disputados não pode ser apagado
  -- (desativar o membro mantém o histórico).
  membro_id uuid not null references public.membros (id),

  created_at timestamptz not null default now(),

  -- Cada jogador aparece no máximo uma vez por jogo.
  primary key (jogo_id, membro_id)
);

comment on table public.presencas is
  'Quem jogou cada partida. Leitura pública; só a diretoria marca e desmarca.';

-- A chave primária já serve para "presenças de um jogo".
-- Este índice serve para "jogos de um jogador" (perfil).
create index presencas_membro_idx on public.presencas (membro_id);


-- ---------------------------------------------------------------------
-- 3. Dados antigos: quem já fez gol (ou deu assistência) jogou
-- ---------------------------------------------------------------------
-- Feito ANTES de criar os triggers: o trigger de presença exige alguém
-- da diretoria logado, e aqui quem roda é o SQL Editor.
-- "on conflict do nothing" = se já estiver na lista, não faz nada.
insert into public.presencas (jogo_id, membro_id)
select distinct g.jogo_id, g.membro_id
  from public.gols g
 where g.membro_id is not null
on conflict do nothing;


-- ---------------------------------------------------------------------
-- 4. Regra: presença só pela diretoria e só em jogo realizado
-- ---------------------------------------------------------------------
-- Roda ANTES de cada insert em "presencas".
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
   where id = new.jogo_id;

  if v_status is distinct from 'realizado' then
    raise exception 'A lista de quem jogou só abre em jogo realizado (com placar).';
  end if;

  return new;
end;
$$;

create trigger presencas_validar
  before insert on public.presencas
  for each row
  execute function public.validar_presenca();


-- ---------------------------------------------------------------------
-- 5. Regra: não tirar a presença de quem tem gol ou assistência
-- ---------------------------------------------------------------------
-- Roda ANTES de cada delete em "presencas".
-- Exceção: quando o próprio jogo foi apagado (cascade), tudo sai junto.
create or replace function public.validar_remocao_presenca()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.jogos where id = old.jogo_id) then
    return old;   -- jogo apagado: as presenças vão junto
  end if;

  if exists (
    select 1 from public.gols
     where jogo_id = old.jogo_id
       and (membro_id = old.membro_id or assistencia_id = old.membro_id)
  ) then
    raise exception 'Esse jogador tem gol ou assistência neste jogo. Remova da súmula antes de tirar a presença.';
  end if;

  return old;
end;
$$;

create trigger presencas_validar_remocao
  before delete on public.presencas
  for each row
  execute function public.validar_remocao_presenca();


-- ---------------------------------------------------------------------
-- 6. Regra: gol ou assistência lançado = presença marcada
-- ---------------------------------------------------------------------
-- Roda DEPOIS de cada insert em "gols". Quem lança o gol é a diretoria,
-- então o trigger de presença (item 4) também aceita.
create or replace function public.presenca_pelo_gol()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.presencas (jogo_id, membro_id)
  select new.jogo_id, m.id
    from (values (new.membro_id), (new.assistencia_id)) as m (id)
   where m.id is not null
  on conflict do nothing;

  return new;
end;
$$;

create trigger gols_marcar_presenca
  after insert on public.gols
  for each row
  execute function public.presenca_pelo_gol();


-- ---------------------------------------------------------------------
-- 7. Regra: jogo com presenças não sai de "realizado"
-- ---------------------------------------------------------------------
-- Mesma ideia da migration 0005 para os gols: para mudar o status,
-- primeiro desmarca quem jogou.
create or replace function public.validar_status_com_presencas()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_presencas int;
begin
  if new.status = 'realizado' then
    return new;
  end if;

  select count(*) into v_presencas
    from public.presencas
   where jogo_id = new.id;

  if v_presencas > 0 then
    raise exception 'Este jogo tem % jogador(es) na lista de quem jogou. Desmarque todos antes de mudar o status.',
      v_presencas;
  end if;

  return new;
end;
$$;

create trigger jogos_validar_status_com_presencas
  before update on public.jogos
  for each row
  execute function public.validar_status_com_presencas();

-- Essas funções só servem para os triggers: ninguém chama pela API.
revoke execute on function public.validar_presenca()             from public, anon, authenticated;
revoke execute on function public.validar_remocao_presenca()     from public, anon, authenticated;
revoke execute on function public.presenca_pelo_gol()            from public, anon, authenticated;
revoke execute on function public.validar_status_com_presencas() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 8. Segurança da tabela presencas (RLS + grants)
-- ---------------------------------------------------------------------
alter table public.presencas enable row level security;

-- Sem grant explícito, a API responde "permission denied" (42501).
grant select on public.presencas to anon, authenticated;
grant insert, delete on public.presencas to authenticated;

create policy "presencas: todos leem"
  on public.presencas for select
  to anon, authenticated
  using (true);

create policy "presencas: diretoria marca"
  on public.presencas for insert
  to authenticated
  with check ((select public.eh_diretoria()));

create policy "presencas: diretoria desmarca"
  on public.presencas for delete
  to authenticated
  using ((select public.eh_diretoria()));


-- ---------------------------------------------------------------------
-- 9. Ranking de assistências
-- ---------------------------------------------------------------------
-- Igual à vw_artilharia (migration 0007), contando assistências.
-- Só colunas públicas do membro.
create view public.vw_assistencias
with (security_invoker = false)
as
select
  m.id        as membro_id,
  m.nome,
  m.apelido,
  m.foto_url,
  m.ativo,
  j.temporada,
  j.tipo,
  j.competicao_id,
  count(*)::int as assistencias
from public.gols g
join public.jogos_publico j on j.id = g.jogo_id
join public.membros m       on m.id = g.assistencia_id   -- descarta gol sem assistência
group by m.id, m.nome, m.apelido, m.foto_url, m.ativo,
         j.temporada, j.tipo, j.competicao_id;

comment on view public.vw_assistencias is
  'Assistências por jogador, por temporada, tipo e competição. Só dados públicos do membro.';

revoke all on public.vw_assistencias from anon, authenticated;
grant select on public.vw_assistencias to anon, authenticated;
