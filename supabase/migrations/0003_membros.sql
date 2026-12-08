-- =====================================================================
-- Fase 2: membros (elenco e diretoria) + fotos
-- =====================================================================
-- Uma pessoa do clube pode ser jogador, diretor ou os dois.
--
-- Segurança em resumo:
--   * A TABELA "membros" (com telefone, nascimento, observações...) só é
--     acessível para a diretoria logada.
--   * O público (visitante) lê pela VIEW "membros_publico", que só tem as
--     colunas que podem aparecer no site.
--   * As fotos ficam no bucket "fotos-membros": qualquer um vê, só a
--     diretoria envia/troca/apaga.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tabela
-- ---------------------------------------------------------------------
create table public.membros (
  id uuid primary key default gen_random_uuid(),

  nome text not null check (length(trim(nome)) > 0),
  apelido text,                          -- nome de exibição ("Pelézinho")
  foto_url text,                         -- endereço público da foto no Storage

  eh_jogador boolean not null default true,
  eh_diretor boolean not null default false,
  cargo_diretoria text,                  -- "Presidente", "Tesoureiro"...

  posicao text check (
    posicao in ('goleiro', 'zagueiro', 'lateral', 'volante', 'meia', 'atacante')
  ),
  numero_camisa int check (numero_camisa between 0 and 99),

  -- Dados pessoais (só a diretoria vê)
  data_nascimento date,
  telefone text,
  data_entrada date,
  isento_mensalidade boolean not null default false,
  observacoes text,

  -- Inativo some das listas e do financeiro, mas o histórico fica.
  ativo boolean not null default true,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.membros is
  'Jogadores e diretores do TEF. Dados pessoais: só a diretoria. Público lê pela view membros_publico.';

-- Índice para a lista do elenco (filtra por ativo e ordena por nome).
create index membros_ativo_nome_idx on public.membros (ativo, nome);


-- ---------------------------------------------------------------------
-- 2. updated_at automático
-- ---------------------------------------------------------------------
-- Função genérica: antes de cada UPDATE, grava a hora atual em updated_at.
-- Pode ser reaproveitada por outras tabelas nas próximas fases.
create or replace function public.atualizar_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger membros_updated_at
  before update on public.membros
  for each row
  execute function public.atualizar_updated_at();


-- ---------------------------------------------------------------------
-- 3. Liga o login (perfis) a uma pessoa do elenco
-- ---------------------------------------------------------------------
-- Na Fase 1 a coluna perfis.membro_id foi criada sem a "references",
-- porque a tabela membros ainda não existia. Agora ligamos as duas.
-- "on delete set null": se o membro for apagado, o login continua
-- existindo, só perde a ligação.
alter table public.perfis
  add constraint perfis_membro_id_fkey
  foreign key (membro_id) references public.membros (id) on delete set null;


-- ---------------------------------------------------------------------
-- 4. Segurança da tabela (RLS)
-- ---------------------------------------------------------------------
alter table public.membros enable row level security;

-- Visitante não acessa a tabela (nem existe policy para anon).
revoke all on public.membros from anon;

-- "Porta" da tabela para quem está logado. As policies abaixo decidem
-- se a pessoa logada é mesmo da diretoria.
grant select, insert, update, delete on public.membros to authenticated;

create policy "membros: diretoria lê"
  on public.membros
  for select
  to authenticated
  using ((select public.eh_diretoria()));

create policy "membros: diretoria cria"
  on public.membros
  for insert
  to authenticated
  with check ((select public.eh_diretoria()));

create policy "membros: diretoria altera"
  on public.membros
  for update
  to authenticated
  using ((select public.eh_diretoria()))
  with check ((select public.eh_diretoria()));

-- Apagar: só diretoria. Na Fase 4 a tabela "gols" vai apontar para
-- membros SEM "on delete cascade"; aí o próprio banco recusa apagar
-- quem tem gol (o certo nesses casos é desativar).
create policy "membros: diretoria apaga"
  on public.membros
  for delete
  to authenticated
  using ((select public.eh_diretoria()));


-- ---------------------------------------------------------------------
-- 5. View pública (o que o visitante pode ver)
-- ---------------------------------------------------------------------
-- Uma view é uma "consulta salva" que se usa como se fosse tabela.
-- Esta roda com a permissão do DONO (o banco), por isso consegue ler
-- "membros" mesmo para o visitante; mas ela só expõe as colunas abaixo.
-- Telefone, nascimento, observações e isenção ficam de fora.
--
-- Obs.: o painel do Supabase (Advisors) pode mostrar um aviso
-- "security definer view" sobre ela. Aqui isso é de propósito.
create view public.membros_publico
with (security_invoker = false)
as
select
  id,
  nome,
  apelido,
  foto_url,
  eh_jogador,
  eh_diretor,
  cargo_diretoria,
  posicao,
  numero_camisa,
  ativo
from public.membros;

comment on view public.membros_publico is
  'Colunas públicas do elenco (sem dados pessoais). Liberada para visitantes.';

-- Só leitura, para todo mundo. Ninguém grava pela view.
revoke all on public.membros_publico from anon, authenticated;
grant select on public.membros_publico to anon, authenticated;


-- ---------------------------------------------------------------------
-- 6. Fotos: bucket "fotos-membros" no Storage
-- ---------------------------------------------------------------------
-- public = true: qualquer um abre a foto pelo endereço (precisa aparecer
-- no site e na prévia do WhatsApp). Limite de 2 MB e só imagens.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fotos-membros',
  'fotos-membros',
  true,
  2097152,                                     -- 2 MB em bytes
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- Enviar, trocar e apagar fotos: só a diretoria.
-- (As regras de arquivos ficam na tabela storage.objects.)
create policy "fotos-membros: diretoria lista"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'fotos-membros' and (select public.eh_diretoria()));

create policy "fotos-membros: diretoria envia"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'fotos-membros' and (select public.eh_diretoria()));

create policy "fotos-membros: diretoria altera"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'fotos-membros' and (select public.eh_diretoria()))
  with check (bucket_id = 'fotos-membros' and (select public.eh_diretoria()));

create policy "fotos-membros: diretoria apaga"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'fotos-membros' and (select public.eh_diretoria()));
