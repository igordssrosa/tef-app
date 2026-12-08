import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { destinoSeguro } from "@/lib/rotas";

/**
 * Destino dos links enviados por e-mail (recuperar senha e, na Fase 7, convite).
 *
 * Aceita dois formatos:
 * - `?code=...`: link padrão do Supabase (modelo de e-mail original). Só
 *   funciona no MESMO navegador em que a recuperação foi pedida.
 * - `?token_hash=...&type=recovery`: usado se um dia o modelo de e-mail for
 *   personalizado (exige SMTP próprio no Supabase). Funciona em qualquer aparelho.
 *
 * Depois de validar, a pessoa fica logada e segue para criar a nova senha.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  // Recuperação e convite: a pessoa precisa (re)definir a senha.
  // O link padrão (com "code") só é usado para recuperação neste app.
  const padrao =
    code || tipo === "recovery" || tipo === "invite" ? "/redefinir-senha" : "/";
  const destino = destinoSeguro(searchParams.get("next"), padrao);

  const supabase = await createClient();
  let ok = false;

  if (tokenHash && tipo) {
    const { error } = await supabase.auth.verifyOtp({
      type: tipo,
      token_hash: tokenHash,
    });
    ok = !error;
  } else if (code) {
    // Link padrão do Supabase: troca o código pela sessão usando o
    // "code verifier" guardado em cookie quando o link foi pedido.
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  const url = new URL(ok ? destino : "/login?erro=link", request.url);
  return NextResponse.redirect(url);
}
