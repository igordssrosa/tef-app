-- =====================================================================
-- Ajustes de segurança (revisão geral)
-- =====================================================================
-- 1. "gols.created_by" (o id do login de quem lançou o gol) não aparece
--    em nenhuma tela. O visitante já não lia (migration 0006), mas
--    qualquer usuário logado ainda lia. Agora ninguém lê pela API.
-- 2. "adversarios.observacoes" é anotação da diretoria sobre o time
--    adversário. O visitante passa a ler só nome, escudo e cidade.
--
-- Como funciona: "grant select (coluna1, coluna2...)" libera só aquelas
-- colunas. Pedir outra coluna pela API dá "permission denied". O RLS
-- continua decidindo quais LINHAS cada um vê.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Gols: ninguém lê created_by pela API
-- ---------------------------------------------------------------------
-- A diretoria continua lançando e removendo normalmente (insert/delete
-- não mudam). O banco preenche created_by sozinho no insert, e os
-- triggers (security definer) continuam enxergando tudo.
revoke select on public.gols from authenticated;
grant select (id, jogo_id, membro_id, tipo, minuto, created_at)
  on public.gols to authenticated;


-- ---------------------------------------------------------------------
-- 2. Adversários: visitante não lê as observações
-- ---------------------------------------------------------------------
-- A diretoria (authenticated) continua lendo tudo.
-- A view jogos_publico não usa essa coluna, então nada muda nas telas.
revoke select on public.adversarios from anon;
grant select (id, nome, escudo_url, cidade, created_at)
  on public.adversarios to anon;
