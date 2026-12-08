import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/publico";
import { createClient } from "@/lib/supabase/server";
import { COLUNAS_PUBLICAS, type Membro, type MembroPublico } from "./tipos";

/** Tag de cache do elenco: as Server Actions chamam updateTag(TAG_MEMBROS). */
export const TAG_MEMBROS = "membros";

/**
 * Todo o elenco público (ativos e inativos), em ordem alfabética.
 * Fica em cache para todos os visitantes; é atualizado na hora quando a
 * diretoria salva algo.
 */
export async function listarMembrosPublicos(): Promise<MembroPublico[]> {
  "use cache";
  cacheTag(TAG_MEMBROS);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("membros_publico")
    .select(COLUNAS_PUBLICAS)
    .order("nome");
  if (error) throw new Error(`Erro ao listar o elenco: ${error.message}`);
  return data as MembroPublico[];
}

/** Um membro (só dados públicos), ou null se não existir. */
export async function buscarMembroPublico(
  id: string,
): Promise<MembroPublico | null> {
  "use cache";
  cacheTag(TAG_MEMBROS);
  cacheLife("hours");

  if (!ehUuid(id)) return null;
  const { data, error } = await createPublicClient()
    .from("membros_publico")
    .select(COLUNAS_PUBLICAS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Erro ao buscar membro: ${error.message}`);
  return data as MembroPublico | null;
}

/**
 * Membro completo (com dados pessoais), lido com a sessão de quem está
 * logado. Para visitante o RLS devolve nada → null.
 * Lê cookies: usar dentro de <Suspense>.
 */
export async function buscarMembroCompleto(id: string): Promise<Membro | null> {
  if (!ehUuid(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("membros")
    .select(
      `${COLUNAS_PUBLICAS}, data_nascimento, telefone, data_entrada, isento_mensalidade, observacoes`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[membros] erro ao buscar membro:", error.code, error.message);
    return null;
  }
  return data as Membro | null;
}

/** Evita mandar ao banco um id que nem é UUID (o Postgres daria erro). */
function ehUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
