import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import { COLUNAS_JOGO_PUBLICO, type JogoPublico } from "@/lib/jogos/tipos";
import { ehUuid } from "@/lib/utils";

/*
 * Presenças ("quem jogou") usam a tag de cache dos jogos (TAG_JOGOS):
 * marcar presença, lançar gol ou editar jogo atualiza tudo junto.
 */

/** ids dos membros que jogaram a partida. Em cache para todos. */
export async function listarPresencasDoJogo(jogoId: string): Promise<string[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(jogoId)) return [];
  const { data, error } = await createPublicClient()
    .from("presencas")
    .select("membro_id")
    .eq("jogo_id", jogoId);
  if (error) throw new Error(`Erro ao listar quem jogou: ${error.message}`);
  return data.map((p) => p.membro_id as string);
}

/** Jogos que o membro disputou (mais recentes primeiro). Em cache para todos. */
export async function listarJogosDisputados(membroId: string): Promise<JogoPublico[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(membroId)) return [];
  const supabase = createPublicClient();

  const { data: presencas, error } = await supabase
    .from("presencas")
    .select("jogo_id")
    .eq("membro_id", membroId);
  if (error) throw new Error(`Erro ao listar os jogos disputados: ${error.message}`);
  if (!presencas.length) return [];

  const { data: jogos, error: erroJogos } = await supabase
    .from("jogos_publico")
    .select(COLUNAS_JOGO_PUBLICO)
    .in(
      "id",
      presencas.map((p) => p.jogo_id),
    )
    .order("data", { ascending: false });
  if (erroJogos) throw new Error(`Erro ao listar os jogos: ${erroJogos.message}`);
  return jogos as JogoPublico[];
}
