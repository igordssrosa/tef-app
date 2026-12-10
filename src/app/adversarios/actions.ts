"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TAG_JOGOS } from "@/lib/jogos/dados";
import {
  COLUNAS_ADVERSARIO,
  adversarioSchema,
  type Adversario,
} from "@/lib/jogos/tipos";
import { ehUuid } from "@/lib/utils";

const BUCKET = "escudos-adversarios";
const TAMANHO_MAXIMO = 1024 * 1024; // 1 MB (o bucket também limita)
const TIPOS_ESCUDO: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

type Supabase = Awaited<ReturnType<typeof createClient>>;
export type ResultadoAdversario = { adversario: Adversario } | { erro: string };

/**
 * O formulário manda:
 *   - "dados": JSON com nome e cidade (validado de novo aqui)
 *   - "escudo": a imagem já recortada e comprimida no navegador (opcional)
 *   - "remover_escudo": "1" para tirar o escudo atual
 */
function lerFormulario(formData: FormData) {
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(formData.get("dados") ?? ""));
  } catch {
    return { erro: "Dados do formulário inválidos." } as const;
  }
  const dados = adversarioSchema.safeParse(bruto);
  if (!dados.success) return { erro: dados.error.issues[0].message } as const;

  const escudo = formData.get("escudo");
  const temEscudo = escudo instanceof File && escudo.size > 0;
  if (temEscudo) {
    if (!TIPOS_ESCUDO[escudo.type]) return { erro: "O escudo precisa ser uma imagem." } as const;
    if (escudo.size > TAMANHO_MAXIMO) return { erro: "Imagem muito grande (máx. 1 MB)." } as const;
  }
  return {
    nome: dados.data.nome,
    cidade: dados.data.cidade || null,
    escudo: temEscudo ? escudo : null,
    removerEscudo: formData.get("remover_escudo") === "1",
  } as const;
}

/** Envia o escudo para o Storage e devolve o endereço público. */
async function enviarEscudo(supabase: Supabase, adversarioId: string, escudo: File) {
  // Nome novo a cada envio: o navegador não mostra o escudo antigo do cache.
  const caminho = `${adversarioId}/${Date.now()}.${TIPOS_ESCUDO[escudo.type]}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, escudo, { contentType: escudo.type, cacheControl: "31536000" });
  if (error) {
    console.error("[adversarios] erro ao enviar escudo:", error.message);
    return null;
  }
  return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
}

/** Apaga do Storage os escudos deste bucket (ignora endereços de fora). */
async function apagarEscudos(supabase: Supabase, urls: (string | null)[]) {
  const marcador = `/storage/v1/object/public/${BUCKET}/`;
  const caminhos = urls
    .filter((u): u is string => !!u && u.includes(marcador))
    .map((u) => decodeURIComponent(u.split(marcador)[1]));
  if (!caminhos.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(caminhos);
  if (error) console.error("[adversarios] erro ao apagar escudo:", error.message);
}

function mensagemErro(codigo: string | undefined) {
  if (codigo === "23505") return "Já existe um adversário com esse nome.";
  if (codigo === "42501") return "Você não tem permissão para isso.";
  return "Não foi possível salvar. Tente de novo.";
}

/**
 * Cria (id = null) ou altera um adversário, com escudo opcional.
 * Não redireciona: devolve o adversário salvo. O cadastro rápido do
 * formulário do jogo usa o retorno para já deixar o time escolhido.
 */
export async function salvarAdversario(
  id: string | null,
  formData: FormData,
): Promise<ResultadoAdversario> {
  await exigirSessao(); // não confia só no proxy; o RLS também barra
  if (id !== null && !ehUuid(id)) return { erro: "Adversário não encontrado." };
  const lido = lerFormulario(formData);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();

  // ----- Criar -----
  if (id === null) {
    const novoId = crypto.randomUUID();
    let escudoUrl: string | null = null;
    if (lido.escudo) {
      escudoUrl = await enviarEscudo(supabase, novoId, lido.escudo);
      if (!escudoUrl) return { erro: "Não foi possível enviar o escudo." };
    }
    const { data, error } = await supabase
      .from("adversarios")
      .insert({ id: novoId, nome: lido.nome, cidade: lido.cidade, escudo_url: escudoUrl })
      .select(COLUNAS_ADVERSARIO)
      .single();
    if (error) {
      console.error("[adversarios] erro ao criar:", error.code, error.message);
      await apagarEscudos(supabase, [escudoUrl]); // não deixa imagem órfã
      return { erro: mensagemErro(error.code) };
    }
    updateTag(TAG_JOGOS);
    return { adversario: data as Adversario };
  }

  // ----- Alterar -----
  const { data: atual } = await supabase
    .from("adversarios")
    .select("escudo_url")
    .eq("id", id)
    .maybeSingle();
  if (!atual) return { erro: "Adversário não encontrado." };

  let escudoUrl: string | null = atual.escudo_url;
  if (lido.escudo) {
    escudoUrl = await enviarEscudo(supabase, id, lido.escudo);
    if (!escudoUrl) return { erro: "Não foi possível enviar o escudo." };
  } else if (lido.removerEscudo) {
    escudoUrl = null;
  }

  const { data, error } = await supabase
    .from("adversarios")
    .update({ nome: lido.nome, cidade: lido.cidade, escudo_url: escudoUrl })
    .eq("id", id)
    .select(COLUNAS_ADVERSARIO);
  if (error || !data?.length) {
    console.error("[adversarios] erro ao alterar:", error?.code, error?.message);
    if (lido.escudo) await apagarEscudos(supabase, [escudoUrl]);
    return { erro: mensagemErro(error?.code ?? "42501") };
  }
  // Escudo trocado ou removido: apaga o antigo.
  if (atual.escudo_url && atual.escudo_url !== escudoUrl) {
    await apagarEscudos(supabase, [atual.escudo_url]);
  }

  updateTag(TAG_JOGOS);
  return { adversario: data[0] as Adversario };
}

/** Exclui um adversário. Só funciona se ele não tiver jogos. */
export async function excluirAdversario(id: string): Promise<{ erro: string } | undefined> {
  await exigirSessao();
  if (!ehUuid(id)) return { erro: "Adversário não encontrado." };
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("adversarios")
    .delete()
    .eq("id", id)
    .select("escudo_url");
  if (error || !data?.length) {
    console.error("[adversarios] erro ao excluir:", error?.code, error?.message);
    // 23503: ainda há jogos apontando para este adversário.
    if (error?.code === "23503") {
      return { erro: "Esse adversário tem jogos cadastrados. Apague os jogos antes." };
    }
    return { erro: mensagemErro(error?.code ?? "42501") };
  }
  await apagarEscudos(supabase, [data[0].escudo_url]);

  updateTag(TAG_JOGOS);
  redirect("/adversarios");
}
