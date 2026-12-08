"use server";

import { updateTag } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import { COLUNAS_GOL, golSchema, paraBancoGol, type Gol } from "@/lib/gols/tipos";
import { ehUuid } from "@/lib/utils";

function mensagemErro(error: { code?: string; message?: string } | null) {
  // P0001 = mensagem escrita por nós nos triggers da migration 0005.
  if (error?.code === "P0001" && error.message) return error.message;
  if (error?.code === "42501") return "Você não tem permissão para isso.";
  if (error?.code === "23503") return "Jogo ou jogador não encontrado.";
  return "Não foi possível salvar o gol. Tente de novo.";
}

/** +1: lança um gol. Devolve o gol criado (a tela troca o "provisório" por ele). */
export async function adicionarGol(
  valores: unknown,
): Promise<{ gol: Gol } | { erro: string }> {
  await exigirSessao(); // não confia só no proxy; o RLS confere de novo
  const lido = golSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gols")
    .insert(paraBancoGol(lido.data))
    .select(COLUNAS_GOL)
    .single();
  if (error) {
    console.error("[gols] erro ao lançar:", error.code, error.message);
    // Quase sempre o erro vem de mudança de outra pessoa (outro diretor
    // lançou o último gol, placar editado...): recarrega a súmula.
    updateTag(TAG_JOGOS);
    return { erro: mensagemErro(error) };
  }

  updateTag(TAG_JOGOS);
  return { gol: data as Gol };
}

/** −1: remove um gol. */
export async function removerGol(id: string): Promise<{ erro: string } | undefined> {
  await exigirSessao();
  if (!ehUuid(id)) return { erro: "Gol inválido." };

  const supabase = await createClient();
  // .select() devolve as linhas apagadas: se vier vazio, o RLS barrou
  // (ou o gol já tinha sido removido por outra pessoa).
  const { data, error } = await supabase.from("gols").delete().eq("id", id).select("id");
  if (error || !data?.length) {
    console.error("[gols] erro ao remover:", error?.code, error?.message);
    updateTag(TAG_JOGOS); // recarrega a súmula com o que está no banco
    return { erro: error ? mensagemErro(error) : "Esse gol já tinha sido removido." };
  }

  updateTag(TAG_JOGOS);
}
