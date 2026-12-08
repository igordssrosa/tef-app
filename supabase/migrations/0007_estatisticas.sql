-- =====================================================================
-- Fase 5: views de estatísticas
-- =====================================================================
-- Duas views (consultas salvas) que fazem as contas no banco:
--
--   * vw_estatisticas_time: campanha do TEF (jogos, V, E, D, gols)
--     separada por temporada + tipo de jogo + competição.
--   * vw_artilharia: gols de cada jogador, separados do mesmo jeito.
--
-- Por que separar em pedaços? Para a tela poder filtrar. Ex.: "temporada
-- 2026, só oficiais" = somar as linhas com temporada = 2026 e tipo =
-- 'oficial'. O aproveitamento NÃO fica na view: porcentagem não se soma,
-- então a tela soma V/E/D e calcula o aproveitamento no fim.
--
-- Não criamos a "vw_jogos_resultado" do plano: a view jogos_publico
-- (migration 0004) já é exatamente isso (resultado V/E/D + nome do
-- adversário e da competição).
--
-- As duas views usam a jogos_publico como base, então seguem as mesmas
-- regras de negócio de lá:
--   * resultado é null em jogo agendado ou cancelado → fica de fora
--   * pênaltis não mudam o resultado (empate continua empate)
--   * W.O. conta V/D, mas não tem placar → não soma gols
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Campanha do time
-- ---------------------------------------------------------------------
-- "count(*) filter (where ...)" conta só as linhas que passam no filtro.
-- "coalesce(x, 0)" troca vazio (null) por zero: W.O. não tem placar.
create view public.vw_estatisticas_time
with (security_invoker = false)
as
select
  j.temporada,
  j.tipo,
  j.competicao_id,                    -- null = amistoso
  j.competicao_nome,
  count(*)::int                                   as jogos,
  (count(*) filter (where j.resultado = 'V'))::int as vitorias,
  (count(*) filter (where j.resultado = 'E'))::int as empates,
  (count(*) filter (where j.resultado = 'D'))::int as derrotas,
  sum(coalesce(j.gols_pro, 0))::int               as gols_pro,
  sum(coalesce(j.gols_contra, 0))::int            as gols_contra,
  sum(coalesce(j.gols_pro, 0) - coalesce(j.gols_contra, 0))::int as saldo
from public.jogos_publico j
where j.resultado is not null          -- só realizado ou W.O.
group by j.temporada, j.tipo, j.competicao_id, j.competicao_nome;

comment on view public.vw_estatisticas_time is
  'Campanha do TEF (jogos, V, E, D, gols) por temporada, tipo e competição. Só jogos realizados ou W.O.';


-- ---------------------------------------------------------------------
-- 2. Artilharia
-- ---------------------------------------------------------------------
-- Junta os gols com o jogo (para saber temporada/tipo/competição) e com
-- o membro (para mostrar nome e foto). Só colunas PÚBLICAS do membro:
-- nada de telefone, nascimento etc.
-- Gol contra a favor (sem autor) fica de fora: não é de ninguém.
create view public.vw_artilharia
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
  count(*)::int as gols
from public.gols g
join public.jogos_publico j on j.id = g.jogo_id
join public.membros m       on m.id = g.membro_id   -- descarta gol sem autor
group by m.id, m.nome, m.apelido, m.foto_url, m.ativo,
         j.temporada, j.tipo, j.competicao_id;

comment on view public.vw_artilharia is
  'Gols por jogador, por temporada, tipo e competição (sem gol contra a favor). Só dados públicos do membro.';


-- ---------------------------------------------------------------------
-- 3. Permissões: só leitura, para todo mundo
-- ---------------------------------------------------------------------
-- Este projeto não libera views novas sozinho: sem o grant dá erro 42501.
revoke all on public.vw_estatisticas_time from anon, authenticated;
revoke all on public.vw_artilharia        from anon, authenticated;
grant select on public.vw_estatisticas_time to anon, authenticated;
grant select on public.vw_artilharia        to anon, authenticated;
