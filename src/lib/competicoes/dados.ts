import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import { ehUuid } from "@/lib/utils";
import { COLUNAS_COMPETICAO, type Competicao } from "./tipos";

/** Todas as competições (temporada mais recente primeiro). Em cache. */
export async function listarCompeticoes(): Promise<Competicao[]> {
  "use cache";
  cacheTag(TAG_JOGOS); // mesma tag dos jogos (ver lib/jogos/dados.ts)
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("competicoes")
    .select(COLUNAS_COMPETICAO)
    .order("temporada", { ascending: false })
    .order("data_inicio", { ascending: false, nullsFirst: false })
    .order("nome");
  if (error) throw new Error(`Erro ao listar competições: ${error.message}`);
  return data as Competicao[];
}

/** Uma competição, ou null se não existir. */
export async function buscarCompeticao(id: string): Promise<Competicao | null> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(id)) return null;
  const { data, error } = await createPublicClient()
    .from("competicoes")
    .select(COLUNAS_COMPETICAO)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Erro ao buscar a competição: ${error.message}`);
  return data as Competicao | null;
}
