-- =====================================================================
-- Fase 10: caixa do time (entradas e saídas além das mensalidades)
-- =====================================================================
-- Segurança em resumo (igual às mensalidades):
--   * Visitante (anon) NÃO tem acesso a nada desta migration.
--   * A diretoria inteira VÊ o caixa e os comprovantes.
--   * Só admin e tesoureiro lançam, alteram e apagam
--     (função pode_editar_financeiro(), da Fase 1).
--
-- Ideias principais:
--   * "lancamentos" guarda só o que NÃO é mensalidade (campo, juiz,
--     bola, patrocínio...). As mensalidades pagas entram no caixa pela
--     view "vw_caixa", sem copiar nada de uma tabela para a outra.
--   * O saldo é CALCULADO (soma das entradas menos as saídas), nunca
--     salvo. Assim ele nunca fica "desatualizado".
--   * A foto do comprovante fica num bucket PRIVADO: só abre com um link
--     temporário gerado para quem está logado na diretoria.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Lançamentos do caixa
-- ---------------------------------------------------------------------
create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),

  -- Dia em que o dinheiro entrou ou saiu.
  data date not null,

  tipo text not null check (tipo in ('entrada', 'saida')),

  -- Para que foi (ou de onde veio) o dinheiro. "mensalidade" NÃO está
  -- aqui de propósito: mensalidade se registra na tela de mensalidades.
  categoria text not null check (categoria in (
    'campo', 'arbitragem', 'material', 'uniforme',
    'confraternizacao', 'patrocinio', 'doacao', 'outro'
  )),

  -- Sempre positivo; quem diz se soma ou subtrai é o "tipo".
  valor numeric(10, 2) not null check (valor > 0),

  descricao text check (char_length(descricao) <= 200),

  -- Jogo ligado ao gasto (opcional). Se o jogo for apagado, o lançamento
  -- continua no caixa (o dinheiro saiu de verdade), só perde o vínculo.
  jogo_id uuid references public.jogos (id) on delete set null,

  -- Caminho da foto dentro do bucket "comprovantes" (ex.: "<id>/123.webp").
  -- Guardamos o caminho, não um link: o link é gerado na hora e expira.
  comprovante_path text,

  -- Quem lançou/alterou por último (preenchido pelo banco, ver trigger).
  registrado_por uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.lancamentos is
  'Entradas e saídas do caixa (fora as mensalidades). Diretoria vê; admin/tesoureiro editam. Visitante: nada.';

-- A tela sempre busca "os lançamentos do mês X" e "os do jogo Y".
create index lancamentos_data_idx on public.lancamentos (data);
create index lancamentos_jogo_idx on public.lancamentos (jogo_id) where jogo_id is not null;


-- ---------------------------------------------------------------------
-- 2. Quem registrou e quando (preenchido pelo banco)
-- ---------------------------------------------------------------------
-- Grava a hora da alteração e, se quem mexeu pode editar o financeiro,
-- quem foi. Por que o "if"? Quando um diretor apaga um jogo, o banco
-- limpa o jogo_id dos lançamentos ligados a ele (on delete set null), e
-- isso também é um "update". Nesse caso o lançamento NÃO deve passar a
-- dizer que foi registrado pelo diretor.
create or replace function public.carimbar_lancamento()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.pode_editar_financeiro() then
    new.registrado_por := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger lancamentos_carimbo
  before insert or update on public.lancamentos
  for each row
  execute function public.carimbar_lancamento();


-- ---------------------------------------------------------------------
-- 3. Segurança da tabela (RLS)
-- ---------------------------------------------------------------------
alter table public.lancamentos enable row level security;

-- Visitante: nenhuma permissão (nem existe policy para anon).
revoke all on public.lancamentos from anon;
grant select, insert, update, delete on public.lancamentos to authenticated;

create policy "lancamentos: diretoria lê"
  on public.lancamentos
  for select
  to authenticated
  using ((select public.eh_diretoria()));

create policy "lancamentos: financeiro cria"
  on public.lancamentos
  for insert
  to authenticated
  with check ((select public.pode_editar_financeiro()));

create policy "lancamentos: financeiro altera"
  on public.lancamentos
  for update
  to authenticated
  using ((select public.pode_editar_financeiro()))
  with check ((select public.pode_editar_financeiro()));

create policy "lancamentos: financeiro apaga"
  on public.lancamentos
  for delete
  to authenticated
  using ((select public.pode_editar_financeiro()));


-- ---------------------------------------------------------------------
-- 4. View: o caixa completo (lançamentos + mensalidades pagas)
-- ---------------------------------------------------------------------
-- "union all" empilha duas consultas com as mesmas colunas:
--   1ª parte: os lançamentos, como estão;
--   2ª parte: cada mensalidade PAGA vira uma entrada da categoria
--             "mensalidade", na data em que foi paga.
-- A coluna "origem" diz de onde veio cada linha.
--
-- "security_invoker = true": a view usa a permissão de QUEM CONSULTA,
-- então o RLS de lancamentos, mensalidades e membros vale aqui também.
create view public.vw_caixa
with (security_invoker = true)
as
select
  'lancamento'::text as origem,
  l.id,
  l.data,
  l.tipo,
  l.categoria,
  l.valor,
  l.descricao,
  l.jogo_id,
  l.comprovante_path,
  null::uuid as membro_id
from public.lancamentos l

union all

select
  'mensalidade'::text as origem,
  m.id,
  m.data_pagamento as data,
  'entrada'::text as tipo,
  'mensalidade'::text as categoria,
  m.valor,
  -- Ex.: "Mensalidade de Zé (dez/2026)"
  'Mensalidade de ' || coalesce(mb.apelido, mb.nome)
    || ' (' || to_char(m.competencia, 'MM/YYYY') || ')' as descricao,
  null::uuid as jogo_id,
  null::text as comprovante_path,
  m.membro_id
from public.mensalidades m
join public.membros mb on mb.id = m.membro_id
-- Isento e pendente não são dinheiro em caixa; valor zero não conta.
where m.status = 'pago'
  and m.valor > 0;

comment on view public.vw_caixa is
  'Caixa completo: lançamentos + mensalidades pagas (como entrada). Só diretoria.';

revoke all on public.vw_caixa from anon, authenticated;
grant select on public.vw_caixa to authenticated;


-- ---------------------------------------------------------------------
-- 5. View: saldo atual (uma linha só)
-- ---------------------------------------------------------------------
-- Soma tudo que entrou e tudo que saiu desde o começo.
-- "filter (where ...)" soma só as linhas daquele tipo.
-- "coalesce(..., 0)": com o caixa vazio, a soma é 0 (e não "nada").
create view public.vw_caixa_saldo
with (security_invoker = true)
as
select
  coalesce(sum(valor) filter (where tipo = 'entrada'), 0) as entradas,
  coalesce(sum(valor) filter (where tipo = 'saida'), 0)   as saidas,
  coalesce(sum(valor) filter (where tipo = 'entrada'), 0)
    - coalesce(sum(valor) filter (where tipo = 'saida'), 0) as saldo
from public.vw_caixa;

comment on view public.vw_caixa_saldo is
  'Saldo do caixa (entradas - saídas de todo o histórico). Só diretoria.';

revoke all on public.vw_caixa_saldo from anon, authenticated;
grant select on public.vw_caixa_saldo to authenticated;


-- ---------------------------------------------------------------------
-- 6. Bucket privado para os comprovantes
-- ---------------------------------------------------------------------
-- public = false: o arquivo NÃO tem endereço aberto. Para ver, o app
-- pede ao Supabase um link temporário (signed URL), e o Supabase só
-- gera esse link para quem passa na policy de leitura abaixo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'comprovantes',
  'comprovantes',
  false,
  2097152,                                     -- 2 MB em bytes
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

-- Ver (gerar o link temporário): a diretoria inteira.
create policy "comprovantes: diretoria lê"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'comprovantes' and (select public.eh_diretoria()));

-- Enviar e apagar: só admin e tesoureiro.
create policy "comprovantes: financeiro envia"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'comprovantes' and (select public.pode_editar_financeiro()));

create policy "comprovantes: financeiro apaga"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'comprovantes' and (select public.pode_editar_financeiro()));
