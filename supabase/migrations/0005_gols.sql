-- =====================================================================
-- Fase 4: súmula de gols
-- =====================================================================
-- Segurança em resumo:
--   * "gols": qualquer um LÊ (gols são públicos); só a diretoria lança
--     (insert) e remove (delete). Não há "update": para corrigir um gol,
--     remove e lança de novo.
--   * Regras garantidas pelo banco (triggers), não só pela tela:
--     - só jogo "realizado" recebe gols (W.O. não soma gols);
--     - o total de gols lançados nunca passa do placar do TEF (gols_pro);
--     - não dá para baixar o placar (ou tirar o jogo de "realizado")
--       se isso deixar mais gols lançados do que o placar permite.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tabela
-- ---------------------------------------------------------------------
create table public.gols (
  id uuid primary key default gen_random_uuid(),

  -- Apagou o jogo? Os gols dele vão junto (cascade).
  jogo_id uuid not null references public.jogos (id) on delete cascade,

  -- Quem fez o gol. Vazio (null) só no "gol contra a favor do TEF".
  -- Sem cascade: o banco NÃO deixa apagar um membro que tem gols
  -- (o certo é desativar o membro e manter o histórico).
  membro_id uuid references public.membros (id),

  tipo text not null default 'normal'
    check (tipo in ('normal', 'penalti', 'falta', 'contra_a_favor')),

  minuto int check (minuto between 0 and 150),   -- opcional

  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),

  -- Gol contra a favor não tem autor; todos os outros têm.
  check ((tipo = 'contra_a_favor') = (membro_id is null))
);

comment on table public.gols is
  'Gols do TEF em cada jogo (súmula). Leitura pública; só a diretoria lança e remove.';

-- Índices para as consultas mais comuns: gols de um jogo e gols de um jogador.
create index gols_jogo_idx on public.gols (jogo_id);
create index gols_membro_idx on public.gols (membro_id);


-- ---------------------------------------------------------------------
-- 2. Regra: gol só em jogo realizado, e nunca mais gols que o placar
-- ---------------------------------------------------------------------
-- Roda ANTES de cada insert em "gols".
-- "security definer" = roda com a permissão do dono da função, para
-- conseguir ler e travar a linha do jogo (a tabela jogos é protegida).
-- "for update" trava o jogo até o fim da transação: se dois diretores
-- apertarem +1 ao mesmo tempo, um espera o outro e a contagem não erra.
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

create trigger gols_validar
  before insert on public.gols
  for each row
  execute function public.validar_gol();


-- ---------------------------------------------------------------------
-- 3. Regra: editar o jogo não pode "desfazer" gols já lançados
-- ---------------------------------------------------------------------
-- Roda ANTES de cada update em "jogos". Se o jogo tem gols lançados e
-- a edição tira o status "realizado" ou baixa o placar do TEF para menos
-- do que já foi lançado, a edição é recusada.
create or replace function public.validar_placar_com_gols()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lancados int;
begin
  select count(*) into v_lancados
    from public.gols
   where jogo_id = new.id;

  if v_lancados = 0 then
    return new;   -- sem gols lançados: pode tudo
  end if;

  if new.status <> 'realizado' then
    raise exception 'Este jogo tem % gol(s) na súmula. Remova os gols da súmula antes de mudar o status.',
      v_lancados;
  end if;

  if coalesce(new.gols_pro, 0) < v_lancados then
    raise exception 'Este jogo tem % gol(s) na súmula. Remova gols da súmula antes de baixar o placar do TEF.',
      v_lancados;
  end if;

  return new;
end;
$$;

create trigger jogos_validar_placar_com_gols
  before update on public.jogos
  for each row
  execute function public.validar_placar_com_gols();

-- Essas funções só servem para os triggers: ninguém chama pela API.
revoke execute on function public.validar_gol()             from public, anon, authenticated;
revoke execute on function public.validar_placar_com_gols() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 4. Segurança (RLS + grants)
-- ---------------------------------------------------------------------
alter table public.gols enable row level security;

-- Sem grant explícito, a API responde "permission denied" (42501).
grant select on public.gols to anon, authenticated;
grant insert, delete on public.gols to authenticated;

create policy "gols: todos leem"
  on public.gols for select
  to anon, authenticated
  using (true);

create policy "gols: diretoria lança"
  on public.gols for insert
  to authenticated
  with check ((select public.eh_diretoria()));

create policy "gols: diretoria remove"
  on public.gols for delete
  to authenticated
  using ((select public.eh_diretoria()));
