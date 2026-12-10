-- =====================================================================
-- 0015: escudo dos times adversários
-- =====================================================================
-- A tabela "adversarios" já tem a coluna escudo_url (criada na 0004 e
-- liberada para o visitante na 0008). Faltava onde guardar a imagem.
--
-- Esta migration cria o bucket "escudos-adversarios" no Storage:
--   * qualquer um VÊ a imagem (aparece no site e na prévia do WhatsApp);
--   * só a DIRETORIA envia, troca e apaga.
--
-- O bucket "escudos" (0010) continua só para o escudo do TEF (só admin).
-- Nenhuma tabela nova: não precisa de grant.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Bucket
-- ---------------------------------------------------------------------
-- public = true: a imagem abre pelo endereço, sem login.
-- Limite de 1 MB. A imagem já chega recortada e comprimida pelo
-- navegador (WebP 512x512, poucos KB). SVG fica de fora: pode ter código.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'escudos-adversarios',
  'escudos-adversarios',
  true,
  1048576,                                     -- 1 MB em bytes
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;


-- ---------------------------------------------------------------------
-- 2. Quem pode mexer nos arquivos: só a diretoria
-- ---------------------------------------------------------------------
-- (Para VER a imagem não precisa de policy: o bucket é público.)

create policy "escudos-adversarios: diretoria lista"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'escudos-adversarios' and (select public.eh_diretoria()));

create policy "escudos-adversarios: diretoria envia"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'escudos-adversarios' and (select public.eh_diretoria()));

create policy "escudos-adversarios: diretoria apaga"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'escudos-adversarios' and (select public.eh_diretoria()));
