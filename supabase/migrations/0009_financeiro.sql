-- =====================================================================
-- Fase 6: financeiro (mensalidades) + configurações
-- =====================================================================
-- Segurança em resumo:
--   * Visitante (anon) NÃO tem acesso a nada desta migration.
--   * "configuracoes": a diretoria lê; só admin altera.
--   * "mensalidades": a diretoria inteira VÊ; só admin e tesoureiro
--     criam, alteram ou apagam (função pode_editar_financeiro(), Fase 1).
--   * Regras garantidas pelo banco, não só pela tela:
--     - competência é sempre o dia 1 do mês;
--     - "pago" exige data e forma de pagamento; os outros status não têm;
--     - um membro tem no máximo uma mensalidade por mês;
--     - "registrado_por" é preenchido pelo banco com quem fez a ação.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Configurações (chave → valor)
-- ---------------------------------------------------------------------
-- Tabela simples de "ajustes" do clube. O valor é texto; quem lê
-- converte (ex.: '20.00' vira número). A tela de editar vem na Fase 7.
create table public.configuracoes (
  chave text primary key,
  valor text,
  updated_at timestamptz not null default now()
);

comment on table public.configuracoes is
  'Ajustes do clube (valor da mensalidade, dia de vencimento...). Diretoria lê; admin altera.';

-- Reaproveita a função da Fase 2 que grava a hora da última alteração.
create trigger configuracoes_updated_at
  before update on public.configuracoes
  for each row
  execute function public.atualizar_updated_at();

-- Valores iniciais. "on conflict do nothing": rodar de novo não estraga
-- o que já tiver sido mudado.
insert into public.configuracoes (chave, valor) values
  ('valor_mensalidade', '20.00'),   -- R$ 20,00
  ('dia_vencimento',    '10'),      -- vence todo dia 10
  ('nome_time',         'TEF Futebol Clube')
on conflict (chave) do nothing;

alter table public.configuracoes enable row level security;

revoke all on public.configuracoes from anon;
grant select, insert, update, delete on public.configuracoes to authenticated;

create policy "configuracoes: diretoria lê"
  on public.configuracoes
  for select
  to authenticated
  using ((select public.eh_diretoria()));

create policy "configuracoes: admin cria"
  on public.configuracoes
  for insert
  to authenticated
  with check ((select public.eh_admin()));

create policy "configuracoes: admin altera"
  on public.configuracoes
  for update
  to authenticated
  using ((select public.eh_admin()))
  with check ((select public.eh_admin()));

create policy "configuracoes: admin apaga"
  on public.configuracoes
  for delete
  to authenticated
  using ((select public.eh_admin()));


-- ---------------------------------------------------------------------
-- 2. Mensalidades
-- ---------------------------------------------------------------------
create table public.mensalidades (
  id uuid primary key default gen_random_uuid(),

  -- Sem cascade: o banco NÃO deixa apagar um membro que tem mensalidade
  -- (o histórico financeiro fica; o certo é desativar o membro).
  membro_id uuid not null references public.membros (id),

  -- Mês de referência, sempre no dia 1 (dezembro/2026 = 2026-12-01).
  competencia date not null check (extract(day from competencia) = 1),

  -- Valor cobrado naquele mês (copiado das configurações na hora de
  -- gerar; se o valor mudar depois, os meses antigos não mudam).
  valor numeric(10, 2) not null check (valor >= 0),

  status text not null default 'pendente'
    check (status in ('pendente', 'pago', 'isento')),

  data_pagamento date,
  forma_pagamento text check (forma_pagamento in ('pix', 'dinheiro', 'outro')),

  -- Quem marcou por último (preenchido pelo banco, ver trigger abaixo).
  registrado_por uuid references auth.users (id) on delete set null,

  observacao text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Um registro por membro por mês.
  unique (membro_id, competencia),

  -- Pago tem data e forma de pagamento; pendente e isento não têm.
  check (
    (status = 'pago' and data_pagamento is not null and forma_pagamento is not null)
    or
    (status <> 'pago' and data_pagamento is null and forma_pagamento is null)
  )
);

comment on table public.mensalidades is
  'Mensalidade de cada membro por mês. Diretoria vê; admin/tesoureiro editam. Visitante: nada.';

-- A tela do financeiro sempre busca "todas as mensalidades do mês X".
-- (Buscas por membro já usam o índice criado pelo unique acima.)
create index mensalidades_competencia_idx on public.mensalidades (competencia);


-- ---------------------------------------------------------------------
-- 3. Quem registrou e quando (preenchido pelo banco)
-- ---------------------------------------------------------------------
-- Antes de cada insert/update grava o usuário logado e a hora.
-- Assim ninguém consegue registrar um pagamento "em nome de outro".
create or replace function public.carimbar_mensalidade()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.registrado_por := auth.uid();
  new.updated_at := now();
  return new;
end;
$$;

create trigger mensalidades_carimbo
  before insert or update on public.mensalidades
  for each row
  execute function public.carimbar_mensalidade();


-- ---------------------------------------------------------------------
-- 4. Segurança da tabela (RLS)
-- ---------------------------------------------------------------------
alter table public.mensalidades enable row level security;

-- Visitante: nenhuma permissão (nem existe policy para anon).
revoke all on public.mensalidades from anon;
grant select, insert, update, delete on public.mensalidades to authenticated;

-- Ver: qualquer pessoa da diretoria (admin, diretor, tesoureiro).
create policy "mensalidades: diretoria lê"
  on public.mensalidades
  for select
  to authenticated
  using ((select public.eh_diretoria()));

-- Criar, alterar e apagar: só admin e tesoureiro.
create policy "mensalidades: financeiro cria"
  on public.mensalidades
  for insert
  to authenticated
  with check ((select public.pode_editar_financeiro()));

create policy "mensalidades: financeiro altera"
  on public.mensalidades
  for update
  to authenticated
  using ((select public.pode_editar_financeiro()))
  with check ((select public.pode_editar_financeiro()));

create policy "mensalidades: financeiro apaga"
  on public.mensalidades
  for delete
  to authenticated
  using ((select public.pode_editar_financeiro()));


-- ---------------------------------------------------------------------
-- 5. View: situação de cada mensalidade
-- ---------------------------------------------------------------------
-- Junta a mensalidade com o nome/foto do membro e calcula:
--   * vencimento = dia "dia_vencimento" do mês da competência;
--   * situacao   = 'atrasado' se ainda está pendente e o vencimento já
--                  passou (no horário de Brasília); senão, o próprio status.
--
-- "security_invoker = true": a view roda com a permissão de QUEM CONSULTA.
-- Então o RLS de mensalidades, membros e configuracoes vale aqui também
-- (visitante não vê nada, mesmo que tente).
create view public.vw_mensalidades_status
with (security_invoker = true)
as
select
  m.id,
  m.membro_id,
  mb.nome,
  mb.apelido,
  mb.foto_url,
  mb.ativo,
  m.competencia,
  m.valor,
  m.status,
  m.data_pagamento,
  m.forma_pagamento,
  m.observacao,
  v.vencimento,
  case
    when m.status = 'pendente'
     and (now() at time zone 'America/Sao_Paulo')::date > v.vencimento
      then 'atrasado'
    else m.status
  end as situacao
from public.mensalidades m
join public.membros mb on mb.id = m.membro_id
-- "lateral": calcula o vencimento uma vez por linha.
-- least(..., 28): todo mês tem pelo menos 28 dias (fevereiro não quebra).
-- Sem a configuração, vence no dia 10.
cross join lateral (
  select (
    m.competencia
    + least(
        coalesce(
          (select c.valor::int from public.configuracoes c where c.chave = 'dia_vencimento'),
          10
        ),
        28
      ) - 1
  ) as vencimento
) v;

comment on view public.vw_mensalidades_status is
  'Mensalidades com nome do membro, vencimento e situação (pendente/atrasado/pago/isento). Só diretoria.';

revoke all on public.vw_mensalidades_status from anon, authenticated;
grant select on public.vw_mensalidades_status to authenticated;


-- ---------------------------------------------------------------------
-- 6. Gerar as mensalidades do mês
-- ---------------------------------------------------------------------
-- Cria uma mensalidade para cada JOGADOR ATIVO que ainda não tem a do mês.
--   * Quem é isento entra como 'isento'.
--   * O valor vem de configuracoes.valor_mensalidade.
--   * Pode rodar de novo sem duplicar (on conflict do nothing): quem
--     entrou no elenco no meio do mês é incluído na segunda vez.
-- Devolve quantas mensalidades foram criadas.
--
-- "security invoker" (padrão): roda com a permissão de quem chama, então
-- o RLS vale. A checagem do papel no começo só dá uma mensagem melhor.
create or replace function public.gerar_mensalidades(p_competencia date)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_mes date := date_trunc('month', p_competencia)::date;   -- força o dia 1
  v_valor numeric(10, 2);
  v_criadas integer;
begin
  if not public.pode_editar_financeiro() then
    raise exception 'Só admin ou tesoureiro pode gerar mensalidades.'
      using errcode = '42501';
  end if;

  select c.valor::numeric into v_valor
    from public.configuracoes c
   where c.chave = 'valor_mensalidade';

  if v_valor is null then
    raise exception 'Defina o valor da mensalidade nas configurações.';
  end if;

  insert into public.mensalidades (membro_id, competencia, valor, status)
  select
    mb.id,
    v_mes,
    v_valor,
    case when mb.isento_mensalidade then 'isento' else 'pendente' end
  from public.membros mb
  where mb.ativo and mb.eh_jogador
  on conflict (membro_id, competencia) do nothing;

  -- row_count = quantas linhas o último comando inseriu de verdade.
  get diagnostics v_criadas = row_count;
  return v_criadas;
end;
$$;

revoke execute on function public.gerar_mensalidades(date) from public, anon;
grant  execute on function public.gerar_mensalidades(date) to authenticated;
