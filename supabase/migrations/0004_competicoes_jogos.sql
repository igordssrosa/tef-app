-- =====================================================================
-- Fase 3: adversários, competições e jogos
-- =====================================================================
-- Segurança em resumo:
--   * "adversarios" e "competicoes": qualquer um LÊ; só a diretoria grava.
--   * "jogos": a TABELA só é acessível para a diretoria logada, porque
--     tem a coluna "observacoes_internas".
--   * O público lê os jogos pela VIEW "jogos_publico", que não tem as
--     observações internas e já traz o resultado (V/E/D) calculado.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Adversários
-- ---------------------------------------------------------------------
create table public.adversarios (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  escudo_url text,                       -- (upload de escudo: fase futura)
  cidade text,
  observacoes text,
  created_at timestamptz not null default now()
);

comment on table public.adversarios is
  'Times que o TEF enfrenta. Leitura pública.';

-- Nome único SEM diferenciar maiúsculas/espaços nas pontas:
-- "Unidos FC" e " unidos fc" contam como o mesmo time.
create unique index adversarios_nome_unico_idx
  on public.adversarios (lower(trim(nome)));


-- ---------------------------------------------------------------------
-- 2. Competições
-- ---------------------------------------------------------------------
create table public.competicoes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),   -- "Copa Várzea 2026"
  temporada int not null check (temporada between 2000 and 2100),  -- ano
  tipo text check (tipo in ('liga', 'copa', 'torneio', 'festival')),
  organizador text,
  data_inicio date,
  data_fim date,
  status text not null default 'em_andamento'
    check (status in ('proxima', 'em_andamento', 'finalizada')),
  colocacao_final text,                  -- "Campeão", "Vice", "Quartas de final"
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- A data de fim não pode ser antes da de início.
  check (data_fim is null or data_inicio is null or data_fim >= data_inicio)
);

comment on table public.competicoes is
  'Campeonatos, copas, torneios e festivais que o TEF disputa. Leitura pública.';

create index competicoes_temporada_idx on public.competicoes (temporada desc);

-- Reaproveita a função criada na Fase 2 (0003_membros.sql).
create trigger competicoes_updated_at
  before update on public.competicoes
  for each row
  execute function public.atualizar_updated_at();


-- ---------------------------------------------------------------------
-- 3. Jogos
-- ---------------------------------------------------------------------
create table public.jogos (
  id uuid primary key default gen_random_uuid(),

  data date not null,
  horario time,
  local text,
  mando text check (mando in ('casa', 'fora', 'neutro')),

  -- Sem "on delete cascade": o banco RECUSA apagar um adversário ou uma
  -- competição que ainda tem jogos (protege o histórico).
  adversario_id uuid not null references public.adversarios (id),
  tipo text not null check (tipo in ('amistoso', 'oficial')),
  competicao_id uuid references public.competicoes (id),
  fase text,                             -- "Rodada 3", "Semifinal"

  status text not null default 'agendado'
    check (status in ('agendado', 'realizado', 'cancelado', 'wo_vitoria', 'wo_derrota')),

  -- Placar do tempo normal (só existe em jogo realizado).
  gols_pro int check (gols_pro >= 0),
  gols_contra int check (gols_contra >= 0),
  -- Disputa de pênaltis (opcional, só informativa).
  penaltis_pro int check (penaltis_pro >= 0),
  penaltis_contra int check (penaltis_contra >= 0),

  observacoes_internas text,             -- só a diretoria vê

  -- Quem cadastrou: o banco preenche sozinho com o id de quem está logado.
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Regras de consistência (o banco garante, mesmo se a tela falhar):

  -- (a) Jogo oficial precisa ser de uma competição.
  constraint jogos_oficial_tem_competicao
    check (tipo = 'amistoso' or competicao_id is not null),

  -- (b) Jogo realizado precisa do placar completo; os outros status
  --     (agendado, cancelado, W.O.) não têm placar nem pênaltis.
  constraint jogos_placar_conforme_status
    check (
      (status = 'realizado' and gols_pro is not null and gols_contra is not null)
      or
      (status <> 'realizado' and gols_pro is null and gols_contra is null
        and penaltis_pro is null and penaltis_contra is null)
    ),

  -- (c) Pênaltis: os dois lados juntos (ou nenhum)...
  constraint jogos_penaltis_completos
    check ((penaltis_pro is null) = (penaltis_contra is null)),

  -- (d) ...só depois de um empate no tempo normal, e alguém vence.
  constraint jogos_penaltis_so_no_empate
    check (
      penaltis_pro is null
      or (gols_pro = gols_contra and penaltis_pro <> penaltis_contra)
    )
);

comment on table public.jogos is
  'Jogos do TEF. Só a diretoria acessa a tabela; o público lê pela view jogos_publico.';
comment on column public.jogos.observacoes_internas is
  'Só a diretoria vê. Fica de fora da view jogos_publico.';

-- Índices: lista de jogos (ordenada por data) e jogos de uma competição.
create index jogos_data_idx on public.jogos (data desc);
create index jogos_competicao_idx on public.jogos (competicao_id);
create index jogos_adversario_idx on public.jogos (adversario_id);

create trigger jogos_updated_at
  before update on public.jogos
  for each row
  execute function public.atualizar_updated_at();


-- ---------------------------------------------------------------------
-- 4. Segurança (RLS)
-- ---------------------------------------------------------------------
alter table public.adversarios enable row level security;
alter table public.competicoes enable row level security;
alter table public.jogos       enable row level security;

-- 4.1 Adversários: todo mundo lê; diretoria grava.
grant select on public.adversarios to anon, authenticated;
grant insert, update, delete on public.adversarios to authenticated;

create policy "adversarios: todos leem"
  on public.adversarios for select
  to anon, authenticated
  using (true);

create policy "adversarios: diretoria cria"
  on public.adversarios for insert
  to authenticated
  with check ((select public.eh_diretoria()));

create policy "adversarios: diretoria altera"
  on public.adversarios for update
  to authenticated
  using ((select public.eh_diretoria()))
  with check ((select public.eh_diretoria()));

create policy "adversarios: diretoria apaga"
  on public.adversarios for delete
  to authenticated
  using ((select public.eh_diretoria()));

-- 4.2 Competições: todo mundo lê; diretoria grava.
grant select on public.competicoes to anon, authenticated;
grant insert, update, delete on public.competicoes to authenticated;

create policy "competicoes: todos leem"
  on public.competicoes for select
  to anon, authenticated
  using (true);

create policy "competicoes: diretoria cria"
  on public.competicoes for insert
  to authenticated
  with check ((select public.eh_diretoria()));

create policy "competicoes: diretoria altera"
  on public.competicoes for update
  to authenticated
  using ((select public.eh_diretoria()))
  with check ((select public.eh_diretoria()));

create policy "competicoes: diretoria apaga"
  on public.competicoes for delete
  to authenticated
  using ((select public.eh_diretoria()));

-- 4.3 Jogos: a tabela é só da diretoria (visitante usa a view).
revoke all on public.jogos from anon;
grant select, insert, update, delete on public.jogos to authenticated;

create policy "jogos: diretoria lê"
  on public.jogos for select
  to authenticated
  using ((select public.eh_diretoria()));

create policy "jogos: diretoria cria"
  on public.jogos for insert
  to authenticated
  with check ((select public.eh_diretoria()));

create policy "jogos: diretoria altera"
  on public.jogos for update
  to authenticated
  using ((select public.eh_diretoria()))
  with check ((select public.eh_diretoria()));

create policy "jogos: diretoria apaga"
  on public.jogos for delete
  to authenticated
  using ((select public.eh_diretoria()));


-- ---------------------------------------------------------------------
-- 5. View pública dos jogos
-- ---------------------------------------------------------------------
-- Igual à membros_publico: roda com a permissão do dono, então o
-- visitante consegue ler, mas só as colunas abaixo (sem as observações
-- internas e sem created_by).
--
-- Já junta (JOIN) o nome do adversário e da competição, e calcula:
--   * temporada = ano da data do jogo
--   * resultado = 'V', 'E' ou 'D' (null se agendado ou cancelado)
--     - W.O. a favor = V; W.O. contra = D
--     - realizado: compara o placar do tempo normal. Pênaltis NÃO mudam
--       o resultado (empate continua empate).
create view public.jogos_publico
with (security_invoker = false)
as
select
  j.id,
  j.data,
  j.horario,
  j.local,
  j.mando,
  j.tipo,
  j.fase,
  j.status,
  j.gols_pro,
  j.gols_contra,
  j.penaltis_pro,
  j.penaltis_contra,
  extract(year from j.data)::int as temporada,
  case
    when j.status = 'wo_vitoria' then 'V'
    when j.status = 'wo_derrota' then 'D'
    when j.status = 'realizado' and j.gols_pro > j.gols_contra then 'V'
    when j.status = 'realizado' and j.gols_pro < j.gols_contra then 'D'
    when j.status = 'realizado' then 'E'
    else null
  end as resultado,
  j.adversario_id,
  a.nome as adversario_nome,
  a.escudo_url as adversario_escudo_url,
  j.competicao_id,
  c.nome as competicao_nome
from public.jogos j
join public.adversarios a on a.id = j.adversario_id
left join public.competicoes c on c.id = j.competicao_id;  -- amistoso não tem competição

comment on view public.jogos_publico is
  'Jogos sem observações internas, com adversário, competição e resultado (V/E/D). Liberada para visitantes.';

-- Só leitura, para todo mundo.
revoke all on public.jogos_publico from anon, authenticated;
grant select on public.jogos_publico to anon, authenticated;
