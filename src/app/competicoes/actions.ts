"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import { competicaoSchema, paraBancoCompeticao } from "@/lib/competicoes/tipos";

export type ResultadoAcao = { erro: string } | undefined;

function mensagemErroBanco(codigo: string | undefined) {
  if (codigo === "42501") return "Você não tem permissão para isso.";
  if (codigo === "23503")
    return "Esta competição tem jogos cadastrados. Exclua ou mude esses jogos antes.";
  if (codigo === "23514") return "Confira os dados (ano e datas).";
  return "Não foi possível salvar. Tente de novo.";
}

function validar(valores: unknown) {
  const lido = competicaoSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message } as const;
  return { dados: paraBancoCompeticao(lido.data) } as const;
}

export async function criarCompeticao(valores: unknown): Promise<ResultadoAcao> {
  await exigirSessao();
  const lido = validar(valores);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("competicoes")
    .insert(lido.dados)
    .select("id")
    .single();
  if (error) {
    console.error("[competicoes] erro ao criar:", error.code, error.message);
    return { erro: mensagemErroBanco(error.code) };
  }

  updateTag(TAG_JOGOS);
  redirect(`/competicoes/${data.id}`);
}

export async function atualizarCompeticao(
  id: string,
  valores: unknown,
): Promise<ResultadoAcao> {
  await exigirSessao();
  const lido = validar(valores);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("competicoes")
    .update(lido.dados)
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    console.error("[competicoes] erro ao atualizar:", error?.code, error?.message);
    return { erro: mensagemErroBanco(error?.code ?? "42501") };
  }

  updateTag(TAG_JOGOS);
  redirect(`/competicoes/${id}`);
}

export async function excluirCompeticao(id: string): Promise<ResultadoAcao> {
  await exigirSessao();
  const supabase = await createClient();

  // O banco recusa (erro 23503) se ainda houver jogos ligados a ela.
  const { data, error } = await supabase
    .from("competicoes")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    console.error("[competicoes] erro ao excluir:", error?.code, error?.message);
    return { erro: mensagemErroBanco(error?.code ?? "42501") };
  }

  updateTag(TAG_JOGOS);
  redirect("/competicoes");
}
