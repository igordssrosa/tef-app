import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  COLUNAS_CAIXA,
  intervaloDoMes,
  type ItemCaixa,
  type Lancamento,
  type Saldo,
} from "./tipos";

/*
 * Caixa NUNCA entra no cache público: tudo é lido com a sessão de quem
 * está logado (o RLS só entrega para a diretoria). Lê cookies, então quem
 * chama precisa estar dentro de <Suspense>.
 */

export const BUCKET_COMPROVANTES = "comprovantes";

/** Quanto tempo vale o link da foto do comprovante (1 hora). */
const VALIDADE_LINK = 60 * 60;

function normalizar(linhas: unknown[] | null): ItemCaixa[] {
  // numeric pode chegar como texto: garantimos número.
  return ((linhas ?? []) as ItemCaixa[]).map((i) => ({ ...i, valor: Number(i.valor) }));
}

/** Tudo que entrou e saiu num mês ("2026-12"), do mais novo para o mais antigo. */
export async function listarCaixaDoMes(mes: string): Promise<ItemCaixa[]> {
  const [inicio, fim] = intervaloDoMes(mes);
  return listarCaixaNoPeriodo(inicio, fim);
}

/** O banco entrega no máximo 1000 linhas por consulta: lemos em páginas. */
const PAGINA = 1000;

/** Tudo que entrou e saiu entre duas datas ("2026-01-01" a "2026-12-31"), incluindo as duas. */
export async function listarCaixaNoPeriodo(inicio: string, fim: string): Promise<ItemCaixa[]> {
  const supabase = await createClient();
  const todas: unknown[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase
      .from("vw_caixa")
      .select(COLUNAS_CAIXA)
      .gte("data", inicio)
      .lte("data", fim)
      // "id" desempata: a ordem fica estável entre uma página e outra.
      .order("data", { ascending: false })
      .order("id")
      .range(de, de + PAGINA - 1);
    if (error) {
      console.error("[caixa] erro ao listar o período:", error.code, error.message);
      throw new Error("Não foi possível carregar o caixa.");
    }
    todas.push(...data);
    if (data.length < PAGINA) break;
  }
  return normalizar(todas);
}

/** Saldo de todo o histórico (null se não deu para ler). */
export async function lerSaldo(): Promise<Saldo | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vw_caixa_saldo")
    .select("entradas, saidas, saldo")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[caixa] erro ao ler o saldo:", error.code, error.message);
    return null;
  }
  return { entradas: Number(data.entradas), saidas: Number(data.saidas), saldo: Number(data.saldo) };
}

/** Lançamentos ligados a um jogo (campo, juiz...). */
export async function listarLancamentosDoJogo(jogoId: string): Promise<Lancamento[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vw_caixa")
    .select(COLUNAS_CAIXA)
    .eq("origem", "lancamento")
    .eq("jogo_id", jogoId)
    .order("data", { ascending: false });
  if (error) {
    console.error("[caixa] erro ao listar do jogo:", error.code, error.message);
    return [];
  }
  // Sem link da foto: o bloco do jogo não mostra o comprovante.
  return normalizar(data).map((l) => ({ ...l, comprovante_url: null })) as Lancamento[];
}

/**
 * Separa os lançamentos (o que não é mensalidade) e gera, de uma vez só,
 * os links temporários das fotos de comprovante.
 */
export async function comLinks(itens: ItemCaixa[]): Promise<Lancamento[]> {
  const lancamentos = itens.filter((i) => i.origem === "lancamento") as Omit<Lancamento, "comprovante_url">[];
  const caminhos = lancamentos.map((l) => l.comprovante_path).filter((c): c is string => !!c);

  const links = new Map<string, string>();
  if (caminhos.length > 0) {
    const supabase = await createClient();
    const { data, error } = await supabase.storage
      .from(BUCKET_COMPROVANTES)
      .createSignedUrls(caminhos, VALIDADE_LINK);
    if (error) console.error("[caixa] erro ao gerar links:", error.message);
    for (const l of data ?? []) {
      if (l.path && l.signedUrl) links.set(l.path, l.signedUrl);
    }
  }

  return lancamentos.map((l) => ({
    ...l,
    comprovante_url: l.comprovante_path ? (links.get(l.comprovante_path) ?? null) : null,
  }));
}
