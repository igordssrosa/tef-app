import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type Papel = "admin" | "diretor" | "tesoureiro";

export type Sessao = {
  userId: string;
  email: string | null;
  /** null = tem login, mas não tem perfil na diretoria (sem acesso). */
  papel: Papel | null;
};

/**
 * Quem está logado agora (ou null para visitante).
 *
 * - Usa getClaims(), que valida o token (nunca getSession() no servidor).
 * - O papel vem da tabela "perfis" (protegida por RLS: cada um lê o seu).
 * - `cache` do React: várias chamadas na mesma requisição consultam uma vez só.
 *
 * Lê cookies: quem chama precisa estar dentro de <Suspense>.
 */
export const getSessao = cache(async (): Promise<Sessao | null> => {
  // Sessão é sempre "na hora": nunca entra na versão pré-gerada da página
  // (o Supabase usa a hora atual para checar se o token venceu).
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: perfil, error } = await supabase
    .from("perfis")
    .select("papel")
    .eq("id", claims.sub)
    .maybeSingle();
  if (error) console.error("[sessao] erro ao ler perfil:", error.code, error.message);

  return {
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    papel: (perfil?.papel as Papel | undefined) ?? null,
  };
});

/**
 * Para páginas e Server Actions privadas. Garante que há login e um papel
 * permitido; senão redireciona. Devolve a sessão já com papel definido.
 */
export async function exigirSessao(
  papeis?: Papel[],
): Promise<Sessao & { papel: Papel }> {
  const sessao = await getSessao();
  if (!sessao) redirect("/login");
  const { papel } = sessao;
  if (!papel || (papeis && !papeis.includes(papel))) redirect("/sem-acesso");
  return { ...sessao, papel };
}
