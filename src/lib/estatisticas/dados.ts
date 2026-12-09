import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import {
  COLUNAS_ARTILHARIA,
  COLUNAS_ASSISTENCIAS,
  COLUNAS_ESTATISTICA,
  type LinhaEstatistica,
  type LinhaRanking,
} from "./tipos";

/*
 * Estatísticas usam a tag de cache dos jogos (TAG_JOGOS): editar um jogo
 * ou lançar um gol já atualiza tudo aqui.
 */

/** Linhas da view vw_estatisticas_time. Em cache para todos. */
export async function listarEstatisticasTime(): Promise<LinhaEstatistica[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("vw_estatisticas_time")
    .select(COLUNAS_ESTATISTICA);
  if (error) throw new Error(`Erro ao ler as estatísticas: ${error.message}`);
  return data as LinhaEstatistica[];
}

/** Linhas da view vw_artilharia. Em cache para todos. */
export async function listarArtilharia(): Promise<LinhaRanking[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("vw_artilharia")
    .select(COLUNAS_ARTILHARIA);
  if (error) throw new Error(`Erro ao ler a artilharia: ${error.message}`);
  return data as unknown as LinhaRanking[];
}

/** Linhas da view vw_assistencias. Em cache para todos. */
export async function listarAssistencias(): Promise<LinhaRanking[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("vw_assistencias")
    .select(COLUNAS_ASSISTENCIAS);
  if (error) throw new Error(`Erro ao ler as assistências: ${error.message}`);
  return data as unknown as LinhaRanking[];
}
