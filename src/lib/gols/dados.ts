import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import { COLUNAS_JOGO_PUBLICO, type JogoPublico } from "@/lib/jogos/tipos";
import { ehUuid } from "@/lib/utils";
import { COLUNAS_GOL, type Gol } from "./tipos";

/*
 * Gols usam a mesma tag de cache dos jogos (TAG_JOGOS): quem lança ou
 * remove um gol chama updateTag(TAG_JOGOS) e tudo se atualiza junto.
 */

/** Gols de um jogo, na ordem em que foram lançados. Em cache para todos. */
export async function listarGolsDoJogo(jogoId: string): Promise<Gol[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(jogoId)) return [];
  const { data, error } = await createPublicClient()
    .from("gols")
    .select(COLUNAS_GOL)
    .eq("jogo_id", jogoId)
    .order("created_at");
  if (error) throw new Error(`Erro ao listar os gols: ${error.message}`);
  return data as Gol[];
}

export type JogoComGols = { jogo: JogoPublico; gols: Gol[] };

/**
 * Jogos em que o membro marcou (mais recentes primeiro), cada um com os
 * gols dele naquele jogo. Em cache para todos.
 */
export async function listarGolsDoMembro(membroId: string): Promise<JogoComGols[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(membroId)) return [];
  const supabase = createPublicClient();

  const { data: gols, error } = await supabase
    .from("gols")
    .select(COLUNAS_GOL)
    .eq("membro_id", membroId);
  if (error) throw new Error(`Erro ao listar os gols: ${error.message}`);
  if (!gols.length) return [];

  const ids = [...new Set(gols.map((g) => g.jogo_id))];
  const { data: jogos, error: erroJogos } = await supabase
    .from("jogos_publico")
    .select(COLUNAS_JOGO_PUBLICO)
    .in("id", ids)
    .order("data", { ascending: false });
  if (erroJogos) throw new Error(`Erro ao listar os jogos: ${erroJogos.message}`);

  return (jogos as JogoPublico[]).map((jogo) => ({
    jogo,
    gols: (gols as Gol[]).filter((g) => g.jogo_id === jogo.id),
  }));
}
