import { z } from "zod";
import { hojeNoBrasil } from "@/lib/datas";

export const STATUS_MENSALIDADE = ["pendente", "pago", "isento"] as const;
export type StatusMensalidade = (typeof STATUS_MENSALIDADE)[number];

/** Status salvo + "atrasado" (pendente depois do vencimento), calculado pela view. */
export type Situacao = StatusMensalidade | "atrasado";

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  pendente: "Pendente",
  atrasado: "Atrasado",
  pago: "Pago",
  isento: "Isento",
};

export const FORMAS_PAGAMENTO = ["pix", "dinheiro", "outro"] as const;
export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number];

export const ROTULO_FORMA: Record<FormaPagamento, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  outro: "Outro",
};

/** Uma linha da view vw_mensalidades_status. */
export type Mensalidade = {
  id: string;
  membro_id: string;
  nome: string;
  apelido: string | null;
  foto_url: string | null;
  ativo: boolean;
  competencia: string; // "2026-12-01"
  valor: number;
  status: StatusMensalidade;
  data_pagamento: string | null;
  forma_pagamento: FormaPagamento | null;
  observacao: string | null;
  vencimento: string;
  situacao: Situacao;
};

export const COLUNAS_MENSALIDADE =
  "id, membro_id, nome, apelido, foto_url, ativo, competencia, valor, status, data_pagamento, forma_pagamento, observacao, vencimento, situacao";

// ---------------------------------------------------------------------
// Meses ("2026-12")
// ---------------------------------------------------------------------

const REGEX_MES = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Mês atual no Brasil, no formato "2026-12". */
export function mesAtual() {
  return hojeNoBrasil().slice(0, 7);
}

/** Lê o ?mes= do endereço; qualquer coisa estranha vira o mês atual. */
export function lerMes(valor: unknown): string {
  if (typeof valor !== "string") return mesAtual();
  const m = REGEX_MES.exec(valor);
  if (!m) return mesAtual();
  const ano = Number(m[1]);
  return ano >= 2000 && ano <= 2100 ? valor : mesAtual();
}

/** "2026-12" → "2026-12-01" (como o banco guarda a competência). */
export function competenciaDoMes(mes: string) {
  return `${mes}-01`;
}

/** Soma (ou subtrai) meses: ("2026-12", 1) → "2027-01". */
export function somarMeses(mes: string, n: number) {
  const [ano, m] = mes.split("-").map(Number);
  const total = ano * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

const NOMES_MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-12" ou "2026-12-01" → "dezembro de 2026" */
export function rotuloMes(mes: string) {
  const [ano, m] = mes.split("-").map(Number);
  return `${NOMES_MESES[m - 1]} de ${ano}`;
}

/** "2026-12-01" → "dez/26" (histórico compacto). */
export function rotuloMesCurto(mes: string) {
  const [ano, m] = mes.split("-").map(Number);
  return `${NOMES_MESES[m - 1].slice(0, 3)}/${String(ano).slice(2)}`;
}

// ---------------------------------------------------------------------
// Dinheiro e totais
// ---------------------------------------------------------------------

const REAIS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 20 → "R$ 20,00" */
export function formatarReais(valor: number) {
  return REAIS.format(valor);
}

export type TotaisMes = {
  arrecadado: number;
  emAberto: number;
  pagos: number;
  devendo: number;
  atrasados: number;
  isentos: number;
  /** Quem deveria pagar (pagos + devendo). Isentos ficam de fora. */
  cobrados: number;
};

/** Totais do mês a partir das mensalidades que aparecem na tela. */
export function somarMes(itens: Pick<Mensalidade, "valor" | "situacao">[]): TotaisMes {
  const t: TotaisMes = {
    arrecadado: 0,
    emAberto: 0,
    pagos: 0,
    devendo: 0,
    atrasados: 0,
    isentos: 0,
    cobrados: 0,
  };
  for (const { valor, situacao } of itens) {
    if (situacao === "pago") {
      t.arrecadado += valor;
      t.pagos++;
    } else if (situacao === "isento") {
      t.isentos++;
    } else {
      t.emAberto += valor;
      t.devendo++;
      if (situacao === "atrasado") t.atrasados++;
    }
  }
  t.cobrados = t.pagos + t.devendo;
  return t;
}

/**
 * Membro inativo sai do financeiro, mas o dinheiro que ele já pagou
 * continua contando (o histórico não some).
 */
export function visivelNoFinanceiro(m: Pick<Mensalidade, "ativo" | "status">) {
  return m.ativo || m.status === "pago";
}

// ---------------------------------------------------------------------
// Validação das ações (tela e servidor usam o mesmo schema)
// ---------------------------------------------------------------------

const dataIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
  .refine((d) => !Number.isNaN(Date.parse(`${d}T12:00:00Z`)), "Data inválida.")
  .refine((d) => d <= hojeNoBrasil(), "A data do pagamento não pode ser no futuro.");

export const alteracaoSchema = z.discriminatedUnion("acao", [
  z.object({
    acao: z.literal("pagar"),
    id: z.uuid("Mensalidade inválida."),
    forma: z.enum(FORMAS_PAGAMENTO, "Escolha a forma de pagamento."),
    data: dataIso,
  }),
  z.object({ acao: z.literal("isentar"), id: z.uuid("Mensalidade inválida.") }),
  z.object({ acao: z.literal("reabrir"), id: z.uuid("Mensalidade inválida.") }),
]);

export type Alteracao = z.infer<typeof alteracaoSchema>;

/** O que gravar no banco para cada ação. */
export function paraBancoAlteracao(a: Alteracao) {
  switch (a.acao) {
    case "pagar":
      return { status: "pago", data_pagamento: a.data, forma_pagamento: a.forma } as const;
    case "isentar":
      return { status: "isento", data_pagamento: null, forma_pagamento: null } as const;
    case "reabrir":
      return { status: "pendente", data_pagamento: null, forma_pagamento: null } as const;
  }
}
