import { z } from "zod";
import { hojeNoBrasil } from "@/lib/datas";

export const TIPOS_LANCAMENTO = ["entrada", "saida"] as const;
export type TipoLancamento = (typeof TIPOS_LANCAMENTO)[number];

export const ROTULO_TIPO: Record<TipoLancamento, string> = {
  entrada: "Entrada",
  saida: "Saída",
};

/** Categorias que se lançam à mão (a tabela "lancamentos" aceita estas). */
export const CATEGORIAS = [
  "campo",
  "arbitragem",
  "material",
  "uniforme",
  "confraternizacao",
  "patrocinio",
  "doacao",
  "outro",
] as const;
export type CategoriaLancamento = (typeof CATEGORIAS)[number];

/** Na view vw_caixa também aparece "mensalidade" (vinda das mensalidades pagas). */
export type Categoria = CategoriaLancamento | "mensalidade";

export const ROTULO_CATEGORIA: Record<Categoria, string> = {
  campo: "Campo",
  arbitragem: "Arbitragem",
  material: "Material",
  uniforme: "Uniforme",
  confraternizacao: "Confraternização",
  patrocinio: "Patrocínio",
  doacao: "Doação",
  outro: "Outro",
  mensalidade: "Mensalidades",
};

/** O que aparece na lista de categorias de cada tipo (o banco aceita qualquer uma). */
export const CATEGORIAS_DO_TIPO: Record<TipoLancamento, CategoriaLancamento[]> = {
  entrada: ["patrocinio", "doacao", "confraternizacao", "outro"],
  saida: ["campo", "arbitragem", "material", "uniforme", "confraternizacao", "outro"],
};

/** Uma linha da view vw_caixa. */
export type ItemCaixa = {
  origem: "lancamento" | "mensalidade";
  id: string;
  data: string;
  tipo: TipoLancamento;
  categoria: Categoria;
  valor: number;
  descricao: string | null;
  jogo_id: string | null;
  comprovante_path: string | null;
  membro_id: string | null;
};

export const COLUNAS_CAIXA =
  "origem, id, data, tipo, categoria, valor, descricao, jogo_id, comprovante_path, membro_id";

/** Lançamento como a tela usa (com o link temporário do comprovante, se houver). */
export type Lancamento = ItemCaixa & {
  origem: "lancamento";
  categoria: CategoriaLancamento;
  comprovante_url: string | null;
};

export type Saldo = { entradas: number; saidas: number; saldo: number };

// ---------------------------------------------------------------------
// Contas (puras: servem para o servidor e para a tela)
// ---------------------------------------------------------------------

export type ResumoCaixa = {
  entradas: number;
  saidas: number;
  resultado: number;
  /** Mensalidades recebidas no período (somadas numa linha só na lista). */
  mensalidades: { quantidade: number; total: number };
  /** Saídas por categoria, da maior para a menor. */
  saidasPorCategoria: { categoria: Categoria; total: number }[];
};

export function resumirCaixa(itens: Pick<ItemCaixa, "tipo" | "categoria" | "valor" | "origem">[]): ResumoCaixa {
  let entradas = 0;
  let saidas = 0;
  const mensalidades = { quantidade: 0, total: 0 };
  const porCategoria = new Map<Categoria, number>();

  for (const i of itens) {
    if (i.tipo === "entrada") entradas += i.valor;
    else {
      saidas += i.valor;
      porCategoria.set(i.categoria, (porCategoria.get(i.categoria) ?? 0) + i.valor);
    }
    if (i.origem === "mensalidade") {
      mensalidades.quantidade++;
      mensalidades.total += i.valor;
    }
  }

  return {
    // Centavos: evita 0.1 + 0.2 = 0.30000000000000004 na tela.
    entradas: arredondar(entradas),
    saidas: arredondar(saidas),
    resultado: arredondar(entradas - saidas),
    mensalidades: { ...mensalidades, total: arredondar(mensalidades.total) },
    saidasPorCategoria: [...porCategoria]
      .map(([categoria, total]) => ({ categoria, total: arredondar(total) }))
      .sort((a, b) => b.total - a.total),
  };
}

/** Arredonda para centavos. "|| 0" evita mostrar "-R$ 0,00" (o -0 do JavaScript). */
export function arredondar(valor: number) {
  return Math.round(valor * 100) / 100 || 0;
}

/** Primeiro e último dia do mês ("2026-12" → ["2026-12-01", "2026-12-31"]). */
export function intervaloDoMes(mes: string): [string, string] {
  const [ano, m] = mes.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  return [`${mes}-01`, `${mes}-${String(ultimoDia).padStart(2, "0")}`];
}

// ---------------------------------------------------------------------
// Valor digitado ("50", "50,5", "1.234,56") ↔ número
// ---------------------------------------------------------------------

/** Lê o valor como as pessoas digitam no Brasil. Devolve NaN se não der. */
export function lerValor(texto: string): number {
  const limpo = texto.trim().replace(/^R\$\s*/i, "").replace(/\s/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(limpo)) return Number.NaN;
  // Com vírgula, os pontos são de milhar ("1.234,56"); sem vírgula, o
  // ponto pode ser decimal ("12.5") ou de milhar ("1.234").
  const normal = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(\.\d{3})+$/.test(limpo)
      ? limpo.replace(/\./g, "")
      : limpo;
  return Number(normal);
}

/** 1234.5 → "1234,50" (para preencher o campo ao editar). */
export function valorParaCampo(valor: number) {
  return valor.toFixed(2).replace(".", ",");
}

// ---------------------------------------------------------------------
// Formulário (a tela e o servidor usam o mesmo schema)
// ---------------------------------------------------------------------

export const lancamentoSchema = z
  .object({
    tipo: z.enum(TIPOS_LANCAMENTO, "Escolha entrada ou saída."),
    valor: z
      .string()
      .trim()
      .min(1, "Informe o valor.")
      .refine((v) => Number.isFinite(lerValor(v)), "Valor inválido. Ex.: 150 ou 150,00")
      .refine((v) => lerValor(v) > 0, "O valor precisa ser maior que zero.")
      .refine((v) => lerValor(v) < 100_000_000, "Valor alto demais."),
    categoria: z.enum(CATEGORIAS, "Escolha a categoria."),
    data: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
      .refine((d) => !Number.isNaN(Date.parse(`${d}T12:00:00Z`)), "Data inválida.")
      .refine((d) => d <= hojeNoBrasil(), "A data não pode ser no futuro."),
    descricao: z.string().trim().max(200, "Descrição muito longa (máx. 200 letras)."),
    jogo_id: z.union([z.uuid("Jogo inválido."), z.literal("")]),
  });

export type ValoresLancamento = z.infer<typeof lancamentoSchema>;

export function valoresIniciais(l?: Lancamento | null): ValoresLancamento {
  if (!l) {
    return { tipo: "saida", valor: "", categoria: "campo", data: hojeNoBrasil(), descricao: "", jogo_id: "" };
  }
  return {
    tipo: l.tipo,
    valor: valorParaCampo(l.valor),
    categoria: l.categoria,
    data: l.data,
    descricao: l.descricao ?? "",
    jogo_id: l.jogo_id ?? "",
  };
}

/** O que gravar no banco (registrado_por e updated_at quem põe é o banco). */
export function paraBanco(v: ValoresLancamento) {
  return {
    tipo: v.tipo,
    valor: lerValor(v.valor),
    categoria: v.categoria,
    data: v.data,
    descricao: v.descricao || null,
    jogo_id: v.jogo_id || null,
  };
}
