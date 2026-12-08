import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

/**
 * Fase 0: página provisória. Confere se o app consegue falar com o Supabase
 * usando a URL e a chave pública do .env.local (ou das variáveis da Vercel).
 */
async function StatusSupabase() {
  await connection(); // sempre checa na hora (não usa versão pré-gerada)

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  let ok = false;
  let detalhe = "Variáveis de ambiente do Supabase não configuradas.";

  if (url && chave) {
    try {
      // Endpoint público do Auth: responde 200 se a URL e a chave forem válidas.
      const res = await fetch(`${url}/auth/v1/settings`, {
        headers: { apikey: chave },
        cache: "no-store",
      });
      ok = res.ok;
      detalhe = ok
        ? "Conectado ao Supabase."
        : `Supabase respondeu ${res.status}. Confira a chave.`;
    } catch {
      detalhe = "Não foi possível alcançar o Supabase. Confira a URL.";
    }
  }

  return (
    <p
      className={`flex items-center gap-2 text-sm ${ok ? "text-green-700" : "text-red-700"}`}
    >
      {ok ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
      {detalhe}
    </p>
  );
}

export default function Inicio() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold tracking-tight">
        Central da Diretoria
      </h1>
      <p className="text-muted-foreground">TEF Futebol Clube</p>
      <Suspense
        fallback={
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Verificando conexão…
          </p>
        }
      >
        <StatusSupabase />
      </Suspense>
    </main>
  );
}
