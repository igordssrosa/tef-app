"use server";

import { headers } from "next/headers";
import { refresh, updateTag } from "next/cache";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { TAG_CLUBE } from "@/lib/clube/dados";
import {
  ajustesSchema,
  alterarUsuarioSchema,
  novoUsuarioSchema,
  ROTULO_PAPEL,
} from "@/lib/clube/tipos";
import { ehUuid } from "@/lib/utils";

/*
 * Tudo aqui é só para admin. exigirSessao(["admin"]) confere de novo em
 * cada ação (o proxy sozinho não basta) e o RLS do banco confere uma
 * terceira vez.
 */

type Resultado = { erro: string } | { ok: string };

const SEM_CHAVE =
  "Falta configurar a chave secreta do Supabase (SUPABASE_SECRET_KEY) no servidor.";

function erroBanco(error: { code?: string; message?: string } | null, padrao: string) {
  if (error?.code === "42501") return "Você não tem permissão para isso.";
  return padrao;
}

// ---------------------------------------------------------------------
// Dados do clube
// ---------------------------------------------------------------------

/** Salva nome do time, valor da mensalidade e dia de vencimento. */
export async function salvarAjustes(valores: unknown): Promise<Resultado> {
  await exigirSessao(["admin"]);
  const lido = ajustesSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("configuracoes")
    .upsert([
      { chave: "nome_time", valor: lido.data.nome },
      { chave: "valor_mensalidade", valor: lido.data.valorMensalidade.toFixed(2) },
      { chave: "dia_vencimento", valor: String(lido.data.diaVencimento) },
    ])
    .select("chave");
  if (error || !data?.length) {
    console.error("[configuracoes] erro ao salvar:", error?.code, error?.message);
    return { erro: erroBanco(error ?? { code: "42501" }, "Não foi possível salvar.") };
  }

  updateTag(TAG_CLUBE); // nome do time aparece no site todo
  refresh();
  return { ok: "Configurações salvas." };
}

const BUCKET_ESCUDOS = "escudos";
// 800 KB: o limite de envio das Server Actions é 1 MB (o bucket aceita até 1 MB).
const TAMANHO_MAXIMO_ESCUDO = 800 * 1024;
const TIPOS_ESCUDO: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg" };

/** Caminho do arquivo dentro do bucket, a partir do endereço público. */
function caminhoDoEscudo(url: string | null) {
  const marcador = `/object/public/${BUCKET_ESCUDOS}/`;
  const i = url?.indexOf(marcador) ?? -1;
  return url && i >= 0 ? decodeURIComponent(url.slice(i + marcador.length)) : null;
}

/** Envia um novo escudo (ou remove, se "remover" = "1"). */
export async function salvarEscudo(formData: FormData): Promise<Resultado> {
  await exigirSessao(["admin"]);
  const arquivo = formData.get("escudo");
  const remover = formData.get("remover") === "1";

  const supabase = await createClient();
  const { data: atual } = await supabase
    .from("configuracoes")
    .select("valor")
    .eq("chave", "escudo_url")
    .maybeSingle();

  let novaUrl: string | null = null;
  if (!remover) {
    if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha uma imagem." };
    const extensao = TIPOS_ESCUDO[arquivo.type];
    if (!extensao) return { erro: "O escudo precisa ser PNG ou JPEG." };
    if (arquivo.size > TAMANHO_MAXIMO_ESCUDO) return { erro: "Imagem muito grande (máx. 800 KB)." };

    // Nome novo a cada envio: navegador e celular não mostram o antigo do cache.
    const caminho = `time/escudo-${Date.now()}.${extensao}`;
    const { error } = await supabase.storage
      .from(BUCKET_ESCUDOS)
      .upload(caminho, arquivo, { contentType: arquivo.type, cacheControl: "31536000" });
    if (error) {
      console.error("[configuracoes] erro ao enviar escudo:", error.message);
      return { erro: "Não foi possível enviar a imagem." };
    }
    novaUrl = supabase.storage.from(BUCKET_ESCUDOS).getPublicUrl(caminho).data.publicUrl;
  }

  const { data, error } = await supabase
    .from("configuracoes")
    .upsert({ chave: "escudo_url", valor: novaUrl })
    .select("chave");
  if (error || !data?.length) {
    console.error("[configuracoes] erro ao gravar escudo:", error?.code, error?.message);
    const caminhoNovo = caminhoDoEscudo(novaUrl);
    if (caminhoNovo) await supabase.storage.from(BUCKET_ESCUDOS).remove([caminhoNovo]);
    return { erro: erroBanco(error ?? { code: "42501" }, "Não foi possível salvar o escudo.") };
  }

  // Apaga o arquivo antigo (se havia um).
  const caminhoAntigo = caminhoDoEscudo(atual?.valor ?? null);
  if (caminhoAntigo) {
    const { error: erroRemover } = await supabase.storage
      .from(BUCKET_ESCUDOS)
      .remove([caminhoAntigo]);
    if (erroRemover) console.error("[configuracoes] erro ao apagar escudo antigo:", erroRemover.message);
  }

  updateTag(TAG_CLUBE);
  refresh();
  return { ok: remover ? "Escudo removido." : "Escudo atualizado." };
}

// ---------------------------------------------------------------------
// Usuários da diretoria
// ---------------------------------------------------------------------

/** Endereço do site (para o link do convite voltar para cá). */
async function origemDoSite() {
  // SITE_URL fixa (ex.: https://tef-app-pearl.vercel.app) é a mais segura;
  // sem ela, usa o endereço pelo qual o admin abriu o app.
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host"))?.split(",")[0].trim();
  const protocolo = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${protocolo}://${host}`;
}

function mensagemErroAuth(codigo: string | undefined) {
  if (codigo === "email_exists" || codigo === "user_already_exists")
    return "Este e-mail já tem login no app.";
  if (codigo === "over_email_send_rate_limit")
    return "Limite de e-mails do Supabase atingido. Tente mais tarde ou use uma senha provisória.";
  if (codigo === "weak_password") return "Senha provisória fraca. Use uma mais longa.";
  return null;
}

/**
 * Dá acesso a uma pessoa nova:
 *   - sem senha → convite por e-mail (ela cria a senha pelo link);
 *   - com senha provisória → login criado na hora (o admin passa a senha).
 * Depois grava o papel em "perfis" (com a sessão do admin: o RLS confere).
 */
export async function criarUsuario(valores: unknown): Promise<Resultado> {
  await exigirSessao(["admin"]);
  const lido = novoUsuarioSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message };
  const { email, papel, membroId, senha } = lido.data;

  const admin = createAdminClient();
  if (!admin) return { erro: SEM_CHAVE };

  const resposta = senha
    ? await admin.auth.admin.createUser({ email, password: senha, email_confirm: true })
    : await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${await origemDoSite()}/auth/convite`,
      });
  const usuario = resposta.data.user;
  if (resposta.error || !usuario) {
    console.error("[usuarios] erro ao criar login:", resposta.error?.code, resposta.error?.message);
    return {
      erro: mensagemErroAuth(resposta.error?.code) ?? "Não foi possível criar o acesso. Tente de novo.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("perfis")
    .insert({ id: usuario.id, papel, membro_id: membroId });
  if (error) {
    // 23505 = já existe perfil: a pessoa já estava na lista (ex.: convite
    // pendente, que o Supabase acabou de reenviar). Não apaga ninguém.
    if (error.code === "23505") {
      refresh();
      return senha
        ? { erro: "Este e-mail já tem acesso ao app." }
        : { ok: `Convite reenviado para ${email}. O papel continua o mesmo.` };
    }
    console.error("[usuarios] erro ao gravar perfil:", error.code, error.message);
    // Login criado agora sem papel: desfaz para não sobrar acesso solto.
    const { error: erroDesfazer } = await admin.auth.admin.deleteUser(usuario.id);
    if (erroDesfazer) console.error("[usuarios] erro ao desfazer login:", erroDesfazer.message);
    return { erro: erroBanco(error, "Não foi possível gravar o papel.") };
  }

  refresh();
  return {
    ok: senha
      ? `Acesso criado para ${email} como ${ROTULO_PAPEL[papel]}. Passe a senha provisória para a pessoa.`
      : `Convite enviado para ${email}. O link vale por 24 horas.`,
  };
}

/** Troca o papel e/ou o membro ligado. O admin não altera a si mesmo. */
export async function alterarUsuario(valores: unknown): Promise<Resultado> {
  const sessao = await exigirSessao(["admin"]);
  const lido = alterarUsuarioSchema.safeParse(valores);
  if (!lido.success) return { erro: lido.error.issues[0].message };
  if (lido.data.id === sessao.userId) return { erro: "Você não pode alterar o próprio papel." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("perfis")
    .update({ papel: lido.data.papel, membro_id: lido.data.membroId })
    .eq("id", lido.data.id)
    .select("id");
  if (error || !data?.length) {
    console.error("[usuarios] erro ao alterar:", error?.code, error?.message);
    return { erro: erroBanco(error ?? { code: "42501" }, "Não foi possível salvar.") };
  }

  refresh();
  return { ok: "Usuário atualizado." };
}

/**
 * Remove o acesso: apaga o login (o perfil vai junto, "on delete cascade").
 * Jogos, gols e pagamentos registrados por ela continuam (ficam sem autor).
 */
export async function removerUsuario(id: string): Promise<Resultado> {
  const sessao = await exigirSessao(["admin"]);
  if (!ehUuid(id)) return { erro: "Usuário inválido." };
  if (id === sessao.userId) return { erro: "Você não pode remover o próprio acesso." };

  const admin = createAdminClient();
  if (!admin) return { erro: SEM_CHAVE };

  // Só remove quem é da diretoria (tem perfil), conferido com a sessão do admin.
  const supabase = await createClient();
  const { data: perfil } = await supabase.from("perfis").select("id").eq("id", id).maybeSingle();
  if (!perfil) return { erro: "Usuário não encontrado." };

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    console.error("[usuarios] erro ao remover:", error.code, error.message);
    return { erro: "Não foi possível remover o acesso." };
  }

  refresh();
  return { ok: "Acesso removido." };
}
