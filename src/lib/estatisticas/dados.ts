import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import {
  COLUNAS_ARTILHARIA,
  COLUNAS_ESTATISTICA,
  type LinhaArtilharia,
  type LinhaEstatistica,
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
export async function listarArtilharia(): Promise<LinhaArtilharia[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("vw_artilharia")
    .select(COLUNAS_ARTILHARIA);
  if (error) throw new Error(`Erro ao ler a artilharia: ${error.message}`);
  return data as LinhaArtilharia[];
}
