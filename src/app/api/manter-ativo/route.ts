import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/publico";

/**
 * Mantém o projeto Supabase ativo.
 *
 * No plano gratuito o Supabase pausa o projeto depois de ~7 dias sem uso, e
 * isso derruba o build da Vercel (as páginas públicas leem o banco ao
 * pré-renderizar). A Vercel chama esta rota toda semana (ver `vercel.json`)
 * e ela faz uma leitura mínima numa tabela pública.
 */
export async function GET() {
  const supabase = createPublicClient();
  const { error } = await supabase
    .from("adversarios")
    .select("id", { head: true, count: "exact" })
    .limit(1);

  if (error) {
    return NextResponse.json({ ok: false, erro: error.message }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
