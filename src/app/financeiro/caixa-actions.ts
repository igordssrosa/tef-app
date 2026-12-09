"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { exigirSessao, type Papel } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { BUCKET_COMPROVANTES } from "@/lib/caixa/dados";
import { lancamentoSchema, paraBanco } from "@/lib/caixa/tipos";

/** Quem lança no caixa (o RLS do banco confere de novo). */
const PODE_EDITAR: Papel[] = ["admin", "tesoureiro"];

/** A foto chega já comprimida pelo navegador; o bucket também limita a 2 MB. */
const TAMANHO_MAXIMO = 1024 * 1024;
const TIPOS_FOTO: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

type Supabase = Awaited<ReturnType<typeof createClient>>;
export type ResultadoCaixa = { erro: string } | undefined;

function mensagemErro(codigo: string | undefined) {
  if (codigo === "42501") return "Só admin ou tesoureiro pode alterar o caixa.";
  if (codigo === "23505") return "Este lançamento já foi salvo.";
  if (codigo === "23503") return "O jogo escolhido não existe mais.";
  if (codigo === "23514") return "Algum campo está com valor inválido.";
  return "Não foi possível salvar. Tente de novo.";
}

/**
 * O formulário manda:
 *   - "dados": JSON com os campos (validado de novo aqui com o mesmo schema)
 *   - "comprovante": a foto já comprimida no navegador (opcional)
 *   - "remover_comprovante": "1" para tirar a foto atual
 */
function lerFormulario(formData: FormData) {
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(formData.get("dados") ?? ""));
  } catch {
    return { erro: "Dados do formulário inválidos." } as const;
  }
  const dados = lancamentoSchema.safeParse(bruto);
  if (!dados.success) return { erro: dados.error.issues[0].message } as const;

  const foto = formData.get("comprovante");
  const temFoto = foto instanceof File && foto.size > 0;
  if (temFoto) {
    if (!TIPOS_FOTO[foto.type]) return { erro: "O comprovante precisa ser uma imagem." } as const;
    if (foto.size > TAMANHO_MAXIMO) return { erro: "Foto muito grande (máx. 1 MB)." } as const;
  }

  return {
    valores: dados.data,
    foto: temFoto ? foto : null,
    removerFoto: formData.get("remover_comprovante") === "1",
  } as const;
}

async function enviarFoto(supabase: Supabase, lancamentoId: string, foto: File) {
  const caminho = `${lancamentoId}/${Date.now()}.${TIPOS_FOTO[foto.type]}`;
  const { error } = await supabase.storage
    .from(BUCKET_COMPROVANTES)
    .upload(caminho, foto, { contentType: foto.type });
  if (error) {
    console.error("[caixa] erro ao enviar comprovante:", error.message);
    return null;
  }
  return caminho;
}

async function apagarFotos(supabase: Supabase, caminhos: (string | null)[]) {
  const validos = caminhos.filter((c): c is string => !!c);
  if (validos.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET_COMPROVANTES).remove(validos);
  if (error) console.error("[caixa] erro ao apagar comprovante:", error.message);
}

// ---------------------------------------------------------------------

/**
 * Cria (ehNovo) ou altera um lançamento do caixa. O id do novo vem da
 * tela: dois toques em "Lançar" mandam o mesmo id e o banco recusa o 2º.
 */
export async function salvarLancamento(
  lancamentoId: string,
  ehNovo: boolean,
  formData: FormData,
): Promise<ResultadoCaixa> {
  await exigirSessao(PODE_EDITAR); // não confia só na tela
  if (!z.uuid().safeParse(lancamentoId).success) return { erro: "Lançamento inválido." };
  const id = ehNovo ? null : lancamentoId;
  const lido = lerFormulario(formData);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();

  // Ao editar, lê o caminho da foto atual (para trocar ou remover).
  let fotoAtual: string | null = null;
  if (id) {
    const { data: atual } = await supabase
      .from("lancamentos")
      .select("comprovante_path")
      .eq("id", id)
      .maybeSingle();
    if (!atual) {
      refresh();
      return { erro: "Lançamento não encontrado." };
    }
    fotoAtual = atual.comprovante_path;
  }

  let caminho = fotoAtual;
  if (lido.foto) {
    caminho = await enviarFoto(supabase, lancamentoId, lido.foto);
    if (!caminho) return { erro: "Não foi possível enviar o comprovante." };
  } else if (lido.removerFoto) {
    caminho = null;
  }

  const linha = { ...paraBanco(lido.valores), comprovante_path: caminho };
  // .select() devolve as linhas gravadas: se vier vazio, o RLS barrou.
  const { data, error } = id
    ? await supabase.from("lancamentos").update(linha).eq("id", id).select("id")
    : await supabase.from("lancamentos").insert({ id: lancamentoId, ...linha }).select("id");

  if (error || !data?.length) {
    console.error("[caixa] erro ao salvar:", error?.code, error?.message);
    if (lido.foto) await apagarFotos(supabase, [caminho]); // não deixa foto órfã
    if (!error && id) {
      // Ninguém barrou, mas nada mudou: outra pessoa apagou o lançamento.
      refresh();
      return { erro: "Lançamento não encontrado." };
    }
    return { erro: mensagemErro(error?.code ?? "42501") };
  }

  // Foto trocada ou removida: apaga o arquivo antigo.
  if (fotoAtual && fotoAtual !== caminho) await apagarFotos(supabase, [fotoAtual]);

  refresh();
}

export async function excluirLancamento(id: string): Promise<ResultadoCaixa> {
  await exigirSessao(PODE_EDITAR);
  if (!z.uuid().safeParse(id).success) return { erro: "Lançamento inválido." };
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("lancamentos")
    .delete()
    .eq("id", id)
    .select("comprovante_path");
  if (error || !data?.length) {
    console.error("[caixa] erro ao excluir:", error?.code, error?.message);
    refresh();
    return { erro: error ? mensagemErro(error.code).replace("salvar", "apagar") : "Lançamento não encontrado." };
  }

  await apagarFotos(supabase, [data[0].comprovante_path]);
  refresh();
}
