"use server";

import { updateTag } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import { ehUuid } from "@/lib/utils";

function mensagemErro(error: { code?: string; message?: string } | null) {
  // P0001 = mensagem escrita por nós nos triggers da migration 0011.
  if (error?.code === "P0001" && error.message) return error.message;
  if (error?.code === "42501") return "Você não tem permissão para isso.";
  if (error?.code === "23503") return "Jogo ou jogador não encontrado.";
  return "Não foi possível salvar a presença. Tente de novo.";
}

/**
 * Marca e desmarca quem jogou. Um toque manda um jogador; "Marcar todos"
 * manda vários de uma vez.
 */
export async function salvarPresencas(
  jogoId: string,
  marcar: string[],
  desmarcar: string[],
): Promise<{ erro: string } | undefined> {
  await exigirSessao(); // não confia só no proxy; o RLS e o trigger conferem de novo
  const ids = [...marcar, ...desmarcar];
  if (!ehUuid(jogoId) || !ids.every(ehUuid) || ids.length > 200) {
    return { erro: "Dados inválidos." };
  }

  const supabase = await createClient();

  if (marcar.length) {
    // ignoreDuplicates: se outra pessoa já marcou, não dá erro.
    const { error } = await supabase
      .from("presencas")
      .upsert(
        marcar.map((membro_id) => ({ jogo_id: jogoId, membro_id })),
        { onConflict: "jogo_id,membro_id", ignoreDuplicates: true },
      );
    if (error) return falhou(error);
  }

  if (desmarcar.length) {
    // .select() devolve as linhas apagadas: vazio = o RLS barrou (ou
    // outra pessoa já tinha desmarcado).
    const { data, error } = await supabase
      .from("presencas")
      .delete()
      .eq("jogo_id", jogoId)
      .in("membro_id", desmarcar)
      .select("membro_id");
    if (error) return falhou(error);
    if (!data.length) {
      updateTag(TAG_JOGOS);
      return { erro: "Nada foi desmarcado. A lista foi recarregada." };
    }
  }

  updateTag(TAG_JOGOS);
}

function falhou(error: { code?: string; message?: string }) {
  console.error("[presencas] erro ao salvar:", error.code, error.message);
  // Recarrega a lista com o que está no banco (pode ter mudado por outra pessoa).
  updateTag(TAG_JOGOS);
  return { erro: mensagemErro(error) };
}
