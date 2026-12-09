-- =====================================================================
-- Fase 9 (correção): diretoria lê a coluna "assistencia_id"
-- =====================================================================
-- A migration 0008 trocou a leitura de "gols" da diretoria
-- (authenticated) por uma lista de colunas, para esconder created_by.
-- A 0011 criou assistencia_id e liberou só para o visitante (anon).
-- Resultado: ao lançar um gol, o site pede o gol de volta com
-- assistencia_id, o banco nega e aparece "sem permissão".
--
-- Regra para o futuro: coluna nova e pública em "gols" precisa de
-- grant para anon E authenticated.
-- =====================================================================

grant select (assistencia_id) on public.gols to authenticated;
