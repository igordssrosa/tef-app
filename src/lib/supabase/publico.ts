import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase SEM cookies (sempre como visitante/anon), só para o servidor.
 *
 * Serve para ler dados públicos dentro de funções com "use cache": como não
 * depende de quem está logado, o resultado pode ser guardado em cache e
 * reaproveitado para todo mundo. O RLS garante que só sai o que é público.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
