"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { exigirSessao, type Papel } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import {
  alteracaoSchema,
  competenciaDoMes,
  lerMes,
  paraBancoAlteracao,
  rotuloMes,
} from "@/lib/financeiro/tipos";

/** Quem pode mexer no financeiro (o RLS do banco confere de novo). */
const PODE_EDITAR: Papel[] = ["admin", "tesoureiro"];

function mensagemErro(error: { code?: string; message?: string } | null) {
  // P0001 = mensagem escrita por nós na função gerar_mensalidades.
  if (error?.code === "P0001" && error.message) return error.message;
  if (error?.code === "42501") return "Só admin ou tesoureiro pode alterar o financeiro.";
  return "Não foi possível salvar. Tente de novo.";
}

/** "Gerar mensalidades do mês": uma para cada jogador ativo que ainda não tem. */
export async function gerarMensalidades(
  mes: string,
): Promise<{ ok: string } | { erro: string }> {
  await exigirSessao(PODE_EDITAR);
  const mesValido = lerMes(mes);
  if (mesValido !== mes) return { erro: "Mês inválido." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gerar_mensalidades", {
    p_competencia: competenciaDoMes(mes),
  });
  if (error) {
    console.error("[financeiro] erro ao gerar:", error.code, error.message);
    return { erro: mensagemErro(error) };
  }

  refresh();
  const n = Number(data) || 0;
  if (n === 0) return { ok: `Todos os jogadores já tinham a mensalidade de ${rotuloMes(mes)}.` };
  return {
    ok: `${n} ${n === 1 ? "mensalidade gerada" : "mensalidades geradas"} para ${rotuloMes(mes)}.`,
  };
}

/** Marcar como pago, isentar ou voltar para pendente. */
export async function alterarMensalidade(
  valores: unknown,
): Promise<{ erro: string } | undefined> {
  await exigirSessao(PODE_EDITAR);
  const lido = alteracaoSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message };

  const supabase = await createClient();
  // .select() devolve as linhas alteradas: se vier vazio, o RLS barrou
  // (ou a mensalidade não existe mais).
  const { data, error } = await supabase
    .from("mensalidades")
    .update(paraBancoAlteracao(lido.data))
    .eq("id", lido.data.id)
    .select("id");
  if (error || !data?.length) {
    console.error("[financeiro] erro ao alterar:", error?.code, error?.message);
    refresh(); // mostra o que está no banco
    return { erro: error ? mensagemErro(error) : "Mensalidade não encontrada." };
  }

  refresh();
}

/**
 * Apaga uma mensalidade (ex.: gerada por engano ou de um jogador de
 * teste). Sem mensalidades, o membro pode ser excluído do elenco
 * (se também não tiver gols nem jogos).
 */
export async function excluirMensalidade(id: string): Promise<{ erro: string } | undefined> {
  await exigirSessao(PODE_EDITAR);
  if (!z.uuid().safeParse(id).success) return { erro: "Mensalidade inválida." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("mensalidades").delete().eq("id", id).select("id");
  if (error || !data?.length) {
    console.error("[financeiro] erro ao excluir:", error?.code, error?.message);
    refresh();
    return { erro: error ? mensagemErro(error) : "Mensalidade não encontrada." };
  }

  refresh();
}
