"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { destinoSeguro } from "@/lib/rotas";

export type EstadoForm = { erro?: string; ok?: string } | undefined;

const loginSchema = z.object({
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

export async function entrar(
  _estado: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const dados = loginSchema.safeParse({
    email: formData.get("email"),
    senha: formData.get("senha"),
  });
  if (!dados.success) return { erro: dados.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: dados.data.email,
    password: dados.data.senha,
  });
  if (error) {
    // Registra o motivo real no log do servidor (a tela mostra uma mensagem
    // genérica para não revelar quais e-mails existem).
    console.error("[login] falhou:", error.code, error.message);
    if (error.code === "email_not_confirmed") {
      return { erro: "E-mail ainda não confirmado. Fale com o admin." };
    }
    if (error.status === 429) {
      return { erro: "Muitas tentativas. Aguarde alguns minutos e tente de novo." };
    }
    return { erro: "E-mail ou senha incorretos." };
  }

  // Atualiza menus e botões que dependem de quem está logado.
  revalidatePath("/", "layout");
  redirect(destinoSeguro(formData.get("next")));
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

const emailSchema = z.object({ email: z.email("Informe um e-mail válido.") });

export async function enviarRecuperacao(
  _estado: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const dados = emailSchema.safeParse({ email: formData.get("email") });
  if (!dados.success) return { erro: dados.error.issues[0].message };

  // Endereço do site que está rodando (localhost ou Vercel).
  const origem = (await headers()).get("origin");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    dados.data.email,
    { redirectTo: `${origem}/auth/confirm` },
  );

  // Limite de envios do Supabase: avisa para tentar depois.
  if (error?.status === 429) {
    return { erro: "Muitas tentativas. Aguarde alguns minutos e tente de novo." };
  }

  // Mesma mensagem exista ou não o e-mail: não revela quem é cadastrado.
  return {
    ok: "Se esse e-mail for da diretoria, enviamos um link para criar uma nova senha. Abra o e-mail neste mesmo aparelho e navegador. Confira também o spam.",
  };
}

const novaSenhaSchema = z
  .object({
    senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
    confirmacao: z.string(),
  })
  .refine((d) => d.senha === d.confirmacao, {
    message: "As duas senhas não são iguais.",
  });

export async function redefinirSenha(
  _estado: EstadoForm,
  formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();

  // Checa a sessão aqui também (não confia só no proxy).
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const dados = novaSenhaSchema.safeParse({
    senha: formData.get("senha"),
    confirmacao: formData.get("confirmacao"),
  });
  if (!dados.success) return { erro: dados.error.issues[0].message };

  const { error } = await supabase.auth.updateUser({
    password: dados.data.senha,
  });
  if (error) {
    return {
      erro:
        error.code === "same_password"
          ? "A nova senha precisa ser diferente da atual."
          : "Não foi possível trocar a senha. Tente de novo.",
    };
  }

  return { ok: "Senha alterada com sucesso." };
}
