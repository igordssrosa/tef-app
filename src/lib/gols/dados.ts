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

export type JogoComGols = {
  jogo: JogoPublico;
  /** Gols que o membro marcou neste jogo. */
  gols: Gol[];
  /** Gols em que o membro deu a assistência. */
  assistencias: Gol[];
};

/**
 * Jogos em que o membro marcou ou deu assistência (mais recentes
 * primeiro), cada um com os gols e as assistências dele. Em cache para todos.
 */
export async function listarGolsDoMembro(membroId: string): Promise<JogoComGols[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(membroId)) return [];
  const supabase = createPublicClient();

  // ehUuid acima garante que o id não tem nada além de letras, números e "-".
  const { data, error } = await supabase
    .from("gols")
    .select(COLUNAS_GOL)
    .or(`membro_id.eq.${membroId},assistencia_id.eq.${membroId}`);
  if (error) throw new Error(`Erro ao listar os gols: ${error.message}`);
  const gols = data as Gol[];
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
    gols: gols.filter((g) => g.jogo_id === jogo.id && g.membro_id === membroId),
    assistencias: gols.filter((g) => g.jogo_id === jogo.id && g.assistencia_id === membroId),
  }));
}
