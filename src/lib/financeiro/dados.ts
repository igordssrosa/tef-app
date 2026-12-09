import "server-only";
import { createClient } from "@/lib/supabase/server";
import { COLUNAS_MENSALIDADE, competenciaDoMes, type Mensalidade } from "./tipos";

/*
 * Financeiro NUNCA entra no cache público: tudo é lido com a sessão de
 * quem está logado (o RLS só entrega para a diretoria). Lê cookies, então
 * quem chama precisa estar dentro de <Suspense>.
 */

function normalizar(linhas: unknown[] | null): Mensalidade[] {
  // numeric chega como número, mas garantimos (o Postgres pode mandar texto).
  return ((linhas ?? []) as Mensalidade[]).map((m) => ({ ...m, valor: Number(m.valor) }));
}

/** Mensalidades de um mês ("2026-12"), em ordem alfabética. */
export async function listarMensalidadesDoMes(mes: string): Promise<Mensalidade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vw_mensalidades_status")
    .select(COLUNAS_MENSALIDADE)
    .eq("competencia", competenciaDoMes(mes))
    .order("nome");
  if (error) {
    console.error("[financeiro] erro ao listar o mês:", error.code, error.message);
    throw new Error("Não foi possível carregar o financeiro.");
  }
  return normalizar(data);
}

/** Histórico de um membro, do mês mais novo para o mais antigo. */
export async function listarMensalidadesDoMembro(
  membroId: string,
  limite = 12,
): Promise<Mensalidade[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vw_mensalidades_status")
    .select(COLUNAS_MENSALIDADE)
    .eq("membro_id", membroId)
    .order("competencia", { ascending: false })
    .limit(limite);
  if (error) {
    console.error("[financeiro] erro ao listar membro:", error.code, error.message);
    return [];
  }
  return normalizar(data);
}

/**
 * Quantos jogadores ativos ainda não têm a mensalidade do mês
 * (mostra o botão "Gerar mensalidades" só quando falta alguém).
 */
export async function contarSemMensalidade(comMensalidade: Set<string>) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("membros")
    .select("id")
    .eq("ativo", true)
    .eq("eh_jogador", true);
  if (error) {
    console.error("[financeiro] erro ao contar jogadores:", error.code, error.message);
    return 0;
  }
  return data.filter((m) => !comMensalidade.has(m.id)).length;
}

/** Valor atual da mensalidade (configuracoes.valor_mensalidade). */
export async function lerValorMensalidade(): Promise<number | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("configuracoes")
    .select("valor")
    .eq("chave", "valor_mensalidade")
    .maybeSingle();
  const valor = Number(data?.valor);
  return data?.valor && Number.isFinite(valor) ? valor : null;
}
