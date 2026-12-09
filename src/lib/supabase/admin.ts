import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente com a CHAVE SECRETA (sb_secret_...): ignora o RLS.
 *
 * Usado SÓ para o que o banco não deixa fazer com a sessão: convidar,
 * criar e remover logins (auth.admin). Quem chama precisa ter conferido
 * antes que a pessoa logada é admin (exigirSessao(["admin"])).
 *
 * "server-only": se alguém importar isto num Client Component, o build
 * falha. A chave nunca chega ao navegador.
 *
 * Devolve null se a chave não estiver configurada.
 */
export function createAdminClient() {
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!chave) return null;
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
