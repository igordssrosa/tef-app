"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { TAG_MEMBROS } from "@/lib/membros/dados";
import { membroSchema, paraBanco } from "@/lib/membros/tipos";

export type ResultadoAcao = { erro: string } | undefined;

const BUCKET = "fotos-membros";
const TAMANHO_MAXIMO_FOTO = 2 * 1024 * 1024; // 2 MB (o bucket também limita)
const TIPOS_FOTO: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * O formulário manda:
 *   - "dados": JSON com os campos (validado de novo aqui com o mesmo schema)
 *   - "foto": a imagem já cortada e comprimida no navegador (opcional)
 *   - "remover_foto": "1" para tirar a foto atual
 */
function lerFormulario(formData: FormData) {
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(formData.get("dados") ?? ""));
  } catch {
    return { erro: "Dados do formulário inválidos." } as const;
  }
  const dados = membroSchema.safeParse(bruto);
  if (!dados.success) return { erro: dados.error.issues[0].message } as const;

  const foto = formData.get("foto");
  if (foto instanceof File && foto.size > 0) {
    if (!TIPOS_FOTO[foto.type]) return { erro: "A foto precisa ser uma imagem." } as const;
    if (foto.size > TAMANHO_MAXIMO_FOTO) return { erro: "Foto muito grande (máx. 2 MB)." } as const;
  }

  return {
    valores: dados.data,
    foto: foto instanceof File && foto.size > 0 ? foto : null,
    removerFoto: formData.get("remover_foto") === "1",
  } as const;
}

/** Envia a foto para o Storage e devolve o endereço público. */
async function enviarFoto(supabase: Supabase, membroId: string, foto: File) {
  // Nome novo a cada envio: o navegador não mostra a foto antiga do cache.
  const caminho = `${membroId}/${Date.now()}.${TIPOS_FOTO[foto.type]}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(caminho, foto, { contentType: foto.type, cacheControl: "31536000" });
  if (error) {
    console.error("[membros] erro ao enviar foto:", error.message);
    return null;
  }
  return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
}

/** Endereço público → caminho dentro do bucket (para apagar o arquivo). */
function caminhoDaFoto(url: string | null) {
  const marcador = `/object/public/${BUCKET}/`;
  const i = url?.indexOf(marcador) ?? -1;
  return url && i >= 0 ? decodeURIComponent(url.slice(i + marcador.length)) : null;
}

async function apagarFotos(supabase: Supabase, urls: (string | null)[]) {
  const caminhos = urls.map(caminhoDaFoto).filter((c): c is string => !!c);
  if (caminhos.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(caminhos);
  if (error) console.error("[membros] erro ao apagar foto:", error.message);
}

function mensagemErroBanco(codigo: string | undefined) {
  if (codigo === "42501") return "Você não tem permissão para isso.";
  if (codigo === "23503")
    return "Este membro tem registros ligados a ele (jogos disputados, gols, assistências, mensalidades). Desative em vez de excluir.";
  return "Não foi possível salvar. Tente de novo.";
}

// ---------------------------------------------------------------------

export async function criarMembro(formData: FormData): Promise<ResultadoAcao> {
  await exigirSessao(); // não confia só no proxy
  const lido = lerFormulario(formData);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();
  const id = crypto.randomUUID();

  let fotoUrl: string | null = null;
  if (lido.foto) {
    fotoUrl = await enviarFoto(supabase, id, lido.foto);
    if (!fotoUrl) return { erro: "Não foi possível enviar a foto." };
  }

  const { error } = await supabase
    .from("membros")
    .insert({ id, ...paraBanco(lido.valores), foto_url: fotoUrl });
  if (error) {
    console.error("[membros] erro ao criar:", error.code, error.message);
    await apagarFotos(supabase, [fotoUrl]); // não deixa foto órfã
    return { erro: mensagemErroBanco(error.code) };
  }

  updateTag(TAG_MEMBROS);
  redirect(`/elenco/${id}`);
}

export async function atualizarMembro(
  id: string,
  formData: FormData,
): Promise<ResultadoAcao> {
  await exigirSessao();
  const lido = lerFormulario(formData);
  if ("erro" in lido) return { erro: lido.erro! };

  const supabase = await createClient();
  const { data: atual } = await supabase
    .from("membros")
    .select("foto_url")
    .eq("id", id)
    .maybeSingle();
  if (!atual) return { erro: "Membro não encontrado." };

  let fotoUrl: string | null = atual.foto_url;
  if (lido.foto) {
    fotoUrl = await enviarFoto(supabase, id, lido.foto);
    if (!fotoUrl) return { erro: "Não foi possível enviar a foto." };
  } else if (lido.removerFoto) {
    fotoUrl = null;
  }

  // .select() devolve as linhas alteradas: se vier vazio, o RLS barrou.
  const { data, error } = await supabase
    .from("membros")
    .update({ ...paraBanco(lido.valores), foto_url: fotoUrl })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    console.error("[membros] erro ao atualizar:", error?.code, error?.message);
    if (lido.foto) await apagarFotos(supabase, [fotoUrl]);
    return { erro: mensagemErroBanco(error?.code ?? "42501") };
  }

  // Foto trocada ou removida: apaga o arquivo antigo.
  if (atual.foto_url && atual.foto_url !== fotoUrl) {
    await apagarFotos(supabase, [atual.foto_url]);
  }

  updateTag(TAG_MEMBROS);
  redirect(`/elenco/${id}`);
}

export async function excluirMembro(id: string): Promise<ResultadoAcao> {
  await exigirSessao();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("membros")
    .delete()
    .eq("id", id)
    .select("foto_url");
  if (error || !data?.length) {
    console.error("[membros] erro ao excluir:", error?.code, error?.message);
    return { erro: mensagemErroBanco(error?.code ?? "42501") };
  }

  await apagarFotos(supabase, [data[0].foto_url]);
  updateTag(TAG_MEMBROS);
  redirect("/elenco");
}
