import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { createClient } from "@/lib/supabase/server";
import { ehUuid } from "@/lib/utils";
import {
  COLUNAS_JOGO,
  COLUNAS_JOGO_PUBLICO,
  COLUNAS_ADVERSARIO,
  type Adversario,
  type Jogo,
  type JogoPublico,
} from "./tipos";

/**
 * Tag de cache de jogos, competições e adversários (uma só, porque a
 * view de jogos mostra o nome do adversário e da competição). As Server
 * Actions dessas três coisas chamam updateTag(TAG_JOGOS).
 */
export const TAG_JOGOS = "jogos";

/** Todos os jogos (mais recentes primeiro). Em cache para todos. */
export async function listarJogosPublicos(): Promise<JogoPublico[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("jogos_publico")
    .select(COLUNAS_JOGO_PUBLICO)
    .order("data", { ascending: false })
    .order("horario", { ascending: false, nullsFirst: false });
  if (error) throw new Error(`Erro ao listar os jogos: ${error.message}`);
  return data as JogoPublico[];
}

/** Um jogo (sem observações internas), ou null se não existir. */
export async function buscarJogoPublico(id: string): Promise<JogoPublico | null> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  if (!ehUuid(id)) return null;
  const { data, error } = await createPublicClient()
    .from("jogos_publico")
    .select(COLUNAS_JOGO_PUBLICO)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Erro ao buscar o jogo: ${error.message}`);
  return data as JogoPublico | null;
}

/**
 * Jogo completo (com observações internas), lido com a sessão de quem
 * está logado. Para visitante o RLS devolve nada → null.
 * Lê cookies: usar dentro de <Suspense>.
 */
export async function buscarJogoCompleto(id: string): Promise<Jogo | null> {
  if (!ehUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jogos")
    .select(COLUNAS_JOGO)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[jogos] erro ao buscar jogo:", error.code, error.message);
    return null;
  }
  return data as Jogo | null;
}

/** Todos os adversários, em ordem alfabética (para o formulário). */
export async function listarAdversarios(): Promise<Adversario[]> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("adversarios")
    .select(COLUNAS_ADVERSARIO)
    .order("nome");
  if (error) throw new Error(`Erro ao listar adversários: ${error.message}`);
  return data as Adversario[];
}

/** Um adversário pelo id (para a tela de editar). */
export async function buscarAdversario(id: string): Promise<Adversario | null> {
  "use cache";
  cacheTag(TAG_JOGOS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("adversarios")
    .select(COLUNAS_ADVERSARIO)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[adversarios] erro ao buscar:", error.code, error.message);
    return null;
  }
  return data as Adversario | null;
}
