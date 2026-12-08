-- =====================================================================
-- Fase 1: perfis (quem é da diretoria e qual o papel de cada um)
-- =====================================================================
-- Cada pessoa que faz login no app tem uma linha em auth.users (tabela
-- interna do Supabase Auth). Aqui guardamos o PAPEL dela na diretoria.
--
-- Quem tem login mas NÃO tem linha em perfis é tratado como "sem acesso".
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tabela
-- ---------------------------------------------------------------------
create table public.perfis (
  -- Mesmo id do usuário no Supabase Auth.
  -- "on delete cascade": se o usuário for apagado, o perfil vai junto.
  id uuid primary key references auth.users (id) on delete cascade,

  -- Liga o login a uma pessoa do elenco (opcional).
  -- A tabela "membros" só nasce na Fase 2; a chave estrangeira
  -- (references membros) será adicionada na migration daquela fase.
  membro_id uuid,

  -- Papel na diretoria. O "check" impede gravar qualquer outro valor.
  papel text not null check (papel in ('admin', 'diretor', 'tesoureiro')),

  created_at timestamptz not null default now()
);

comment on table public.perfis is
  'Usuários da diretoria (login) e seus papéis: admin, diretor ou tesoureiro.';


-- ---------------------------------------------------------------------
-- 2. Funções auxiliares (usadas nas regras de segurança desta e das
--    próximas fases)
-- ---------------------------------------------------------------------
-- "security definer": a função roda com permissão de quem a criou, e não
-- de quem chama. Isso é necessário porque as regras de "perfis" consultam
-- a própria tabela "perfis"; sem isso o Postgres entraria em loop.
-- "set search_path = ''": boa prática de segurança para security definer
-- (obriga a escrever public.perfis por extenso).
-- "stable": dentro de uma mesma consulta o resultado não muda, então o
-- Postgres pode calcular uma vez só.

-- Devolve o papel de quem está logado, ou null (visitante / sem perfil).
create or replace function public.papel_atual()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.papel
  from public.perfis p
  where p.id = auth.uid();   -- auth.uid() = id de quem está logado
$$;

-- Verdadeiro se quem está logado é da diretoria (qualquer papel).
create or replace function public.eh_diretoria()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.papel_atual() in ('admin', 'diretor', 'tesoureiro'), false);
$$;

-- Verdadeiro se quem está logado é admin.
create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.papel_atual() = 'admin', false);
$$;

-- Verdadeiro se quem está logado pode EDITAR o financeiro
-- (admin ou tesoureiro). Será usada na Fase 6.
create or replace function public.pode_editar_financeiro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.papel_atual() in ('admin', 'tesoureiro'), false);
$$;

-- Visitantes (anon) não precisam dessas funções.
revoke execute on function public.papel_atual()            from public, anon;
revoke execute on function public.eh_diretoria()           from public, anon;
revoke execute on function public.eh_admin()               from public, anon;
revoke execute on function public.pode_editar_financeiro() from public, anon;
grant  execute on function public.papel_atual()            to authenticated;
grant  execute on function public.eh_diretoria()           to authenticated;
grant  execute on function public.eh_admin()               to authenticated;
grant  execute on function public.pode_editar_financeiro() to authenticated;


-- ---------------------------------------------------------------------
-- 3. Segurança (RLS = Row Level Security)
-- ---------------------------------------------------------------------
-- Com RLS ligado, NINGUÉM lê ou grava nada na tabela, a não ser o que
-- uma "policy" (regra) abaixo liberar explicitamente.
alter table public.perfis enable row level security;

-- Visitante (anon) não tem nenhuma permissão nesta tabela.
-- (Nem existe policy para anon; o revoke é uma segunda camada.)
revoke all on public.perfis from anon;

-- Dica: "(select auth.uid())" em vez de "auth.uid()" faz o Postgres calcular
-- o valor uma vez por consulta, e não uma vez por linha (mais rápido).

-- Leitura: cada um vê o PRÓPRIO perfil...
create policy "perfis: usuário lê o próprio perfil"
  on public.perfis
  for select
  to authenticated
  using (id = (select auth.uid()));

-- ...e o admin vê todos (tela de usuários, Fase 7).
create policy "perfis: admin lê todos"
  on public.perfis
  for select
  to authenticated
  using ((select public.eh_admin()));

-- Criar, alterar e apagar perfis: só admin.
-- Assim ninguém consegue se promover a admin sozinho.
create policy "perfis: admin cria"
  on public.perfis
  for insert
  to authenticated
  with check ((select public.eh_admin()));

create policy "perfis: admin altera"
  on public.perfis
  for update
  to authenticated
  using ((select public.eh_admin()))
  with check ((select public.eh_admin()));

create policy "perfis: admin apaga"
  on public.perfis
  for delete
  to authenticated
  using ((select public.eh_admin()));


-- ---------------------------------------------------------------------
-- 4. Primeiro admin (rodar À PARTE, depois de criar o usuário no painel)
-- ---------------------------------------------------------------------
-- O primeiro admin não consegue ser criado pelo app (ainda não existe
-- nenhum admin para autorizar). Por isso ele é criado à mão, no SQL
-- Editor do Supabase (que roda como dono do banco e ignora o RLS):
--
--   insert into public.perfis (id, papel)
--   select id, 'admin'
--   from auth.users
--   where email = 'SEU-EMAIL-AQUI';
