"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import {
  adversarioSchema,
  jogoSchema,
  paraBancoJogo,
  type Adversario,
} from "@/lib/jogos/tipos";

export type ResultadoAcao = { erro: string } | undefined;

function mensagemErroBanco(codigo: string | undefined) {
  if (codigo === "42501") return "Você não tem permissão para isso.";
  if (codigo === "23503") return "Adversário ou competição não encontrado.";
  if (codigo === "23514") return "Os dados do jogo não batem (confira placar, status e competição).";
  return "Não foi possível salvar. Tente de novo.";
}

/** Valida de novo no servidor (nunca confiar só no navegador). */
function validar(valores: unknown) {
  const lido = jogoSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message } as const;
  return { dados: paraBancoJogo(lido.data) } as const;
}

export async function criarJogo(valores: unknown): Promise<ResultadoAcao> {
  await exigirSessao(); // não confia só no proxy
  const lido = validar(valores);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jogos")
    .insert(lido.dados) // created_by o banco preenche sozinho
    .select("id")
    .single();
  if (error) {
    console.error("[jogos] erro ao criar:", error.code, error.message);
    return { erro: mensagemErroBanco(error.code) };
  }

  updateTag(TAG_JOGOS);
  redirect(`/jogos/${data.id}`);
}

export async function atualizarJogo(
  id: string,
  valores: unknown,
): Promise<ResultadoAcao> {
  await exigirSessao();
  const lido = validar(valores);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();
  // .select() devolve as linhas alteradas: se vier vazio, o RLS barrou.
  const { data, error } = await supabase
    .from("jogos")
    .update(lido.dados)
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    console.error("[jogos] erro ao atualizar:", error?.code, error?.message);
    // P0001 = aviso do banco escrito por nós (ex.: placar menor que os
    // gols já lançados na súmula). Mostra a mensagem como veio.
    if (error?.code === "P0001") return { erro: error.message };
    return { erro: mensagemErroBanco(error?.code ?? "42501") };
  }

  updateTag(TAG_JOGOS);
  redirect(`/jogos/${id}`);
}

export async function excluirJogo(id: string): Promise<ResultadoAcao> {
  await exigirSessao();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("jogos")
    .delete()
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    console.error("[jogos] erro ao excluir:", error?.code, error?.message);
    return { erro: mensagemErroBanco(error?.code ?? "42501") };
  }

  updateTag(TAG_JOGOS);
  redirect("/jogos");
}

/**
 * Cadastro rápido de adversário, de dentro do formulário do jogo.
 * Não redireciona: devolve o adversário criado para já ficar escolhido.
 */
export async function criarAdversario(
  valores: unknown,
): Promise<{ adversario: Adversario } | { erro: string }> {
  await exigirSessao();
  const lido = adversarioSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("adversarios")
    .insert({ nome: lido.data.nome, cidade: lido.data.cidade || null })
    .select("id, nome, cidade")
    .single();
  if (error) {
    console.error("[adversarios] erro ao criar:", error.code, error.message);
    if (error.code === "23505") return { erro: "Já existe um adversário com esse nome." };
    if (error.code === "42501") return { erro: "Você não tem permissão para isso." };
    return { erro: "Não foi possível cadastrar. Tente de novo." };
  }

  updateTag(TAG_JOGOS);
  return { adversario: data as Adversario };
}
