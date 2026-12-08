import { createBrowserClient } from "@supabase/ssr";

/**
 * Cliente Supabase para Client Components (roda no navegador).
 * Usa só a chave pública (publishable): quem protege os dados é o RLS.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
