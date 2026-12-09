-- =====================================================================
-- Fase 7: administração (usuários da diretoria e dados do clube)
-- =====================================================================
-- O que esta migration faz:
--   1. Nome e escudo do time passam a ser PÚBLICOS (aparecem no site e no
--      ícone do app). Valor da mensalidade e vencimento continuam privados.
--   2. Bucket "escudos" no Storage: leitura pública, só o admin envia.
--   3. O admin não pode mudar o PRÓPRIO papel nem se remover
--      (evita o clube ficar sem nenhum admin por engano).
--   4. Função listar_usuarios(): a tela de Configurações mostra o e-mail
--      de cada usuário sem abrir a tabela interna auth.users para a API.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Nome e escudo do time: leitura pública
-- ---------------------------------------------------------------------
-- Cria a chave do escudo (vazia até o admin enviar a imagem).
insert into public.configuracoes (chave, valor) values
  ('escudo_url', null)
on conflict (chave) do nothing;

-- Na Fase 6 o visitante ficou sem acesso nenhum à tabela. Agora ele pode
-- LER (grant), mas a policy abaixo só deixa sair estas duas linhas.
grant select on public.configuracoes to anon;

-- Policies se somam com "OU": a diretoria continua lendo tudo pela
-- policy da Fase 6; o visitante só enxerga nome_time e escudo_url.
create policy "configuracoes: todos leem nome e escudo"
  on public.configuracoes
  for select
  to anon, authenticated
  using (chave in ('nome_time', 'escudo_url'));


-- ---------------------------------------------------------------------
-- 2. Bucket "escudos" no Storage
-- ---------------------------------------------------------------------
-- public = true: qualquer um abre a imagem pelo endereço (site, ícone do
-- app, prévia no WhatsApp). Limite de 1 MB, só PNG ou JPEG (SVG fica de
-- fora: um SVG pode carregar código).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'escudos',
  'escudos',
  true,
  1048576,                               -- 1 MB em bytes
  array['image/png', 'image/jpeg']
)
on conflict (id) do nothing;

-- Enviar, listar e apagar escudos: só o admin.
create policy "escudos: admin lista"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'escudos' and (select public.eh_admin()));

create policy "escudos: admin envia"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'escudos' and (select public.eh_admin()));

create policy "escudos: admin apaga"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'escudos' and (select public.eh_admin()));


-- ---------------------------------------------------------------------
-- 3. Admin não altera nem apaga o próprio perfil
-- ---------------------------------------------------------------------
-- As policies da Fase 1 deixavam o admin mudar QUALQUER perfil, inclusive
-- o dele. Trocamos por versões que excluem a própria linha.
-- "id <> auth.uid()": a linha não pode ser a de quem está logado.
drop policy "perfis: admin altera" on public.perfis;
drop policy "perfis: admin apaga"  on public.perfis;

create policy "perfis: admin altera os outros"
  on public.perfis
  for update
  to authenticated
  using ((select public.eh_admin()) and id <> (select auth.uid()))
  with check ((select public.eh_admin()) and id <> (select auth.uid()));

create policy "perfis: admin apaga os outros"
  on public.perfis
  for delete
  to authenticated
  using ((select public.eh_admin()) and id <> (select auth.uid()));


-- ---------------------------------------------------------------------
-- 4. Lista de usuários para a tela de Configurações
-- ---------------------------------------------------------------------
-- O e-mail fica em auth.users, que NÃO é exposta pela API (e não deve
-- ser). Esta função roda como dona do banco ("security definer"), confere
-- se quem chamou é admin e devolve só as colunas necessárias.
create or replace function public.listar_usuarios()
returns table (
  id            uuid,
  email         text,
  papel         text,
  membro_id     uuid,
  membro_nome   text,
  ultimo_acesso timestamptz,   -- null = ainda não entrou (convite pendente)
  criado_em     timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.eh_admin() then
    -- 42501 = "sem permissão" (o mesmo código que o Postgres usa)
    raise exception 'Só o admin pode ver os usuários.' using errcode = '42501';
  end if;

  return query
    select
      p.id,
      u.email::text,
      p.papel,
      p.membro_id,
      m.nome,
      u.last_sign_in_at,
      p.created_at
    from public.perfis p
    join auth.users u on u.id = p.id
    left join public.membros m on m.id = p.membro_id   -- left: membro é opcional
    order by u.email;
end;
$$;

revoke execute on function public.listar_usuarios() from public, anon;
grant  execute on function public.listar_usuarios() to authenticated;
