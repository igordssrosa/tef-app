import { z } from "zod";

/**
 * Tipos, rótulos e validação de competições.
 * Usado no servidor e no navegador.
 */

export const TIPOS_COMPETICAO = ["liga", "copa", "torneio", "festival"] as const;
export type TipoCompeticao = (typeof TIPOS_COMPETICAO)[number];
export const ROTULO_TIPO_COMPETICAO: Record<TipoCompeticao, string> = {
  liga: "Liga",
  copa: "Copa",
  torneio: "Torneio",
  festival: "Festival",
};

export const STATUS_COMPETICAO = ["proxima", "em_andamento", "finalizada"] as const;
export type StatusCompeticao = (typeof STATUS_COMPETICAO)[number];
export const ROTULO_STATUS_COMPETICAO: Record<StatusCompeticao, string> = {
  proxima: "Próxima",
  em_andamento: "Em andamento",
  finalizada: "Finalizada",
};

export type Competicao = {
  id: string;
  nome: string;
  temporada: number;
  tipo: TipoCompeticao | null;
  organizador: string | null;
  data_inicio: string | null;
  data_fim: string | null;
  status: StatusCompeticao;
  colocacao_final: string | null;
  observacoes: string | null;
};

export const COLUNAS_COMPETICAO =
  "id, nome, temporada, tipo, organizador, data_inicio, data_fim, status, colocacao_final, observacoes";

// ---------------------------------------------------------------------
// Formulário
// ---------------------------------------------------------------------

const dataOpcional = z
  .string()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.");

export const competicaoSchema = z
  .object({
    nome: z.string().trim().min(1, "Informe o nome.").max(80, "Nome muito longo."),
    temporada: z
      .string()
      .trim()
      .refine(
        (v) => /^\d{4}$/.test(v) && Number(v) >= 2000 && Number(v) <= 2100,
        "Informe o ano (ex.: 2026).",
      ),
    tipo: z.union([z.enum(TIPOS_COMPETICAO), z.literal("")]),
    organizador: z.string().trim().max(80, "Texto muito longo."),
    data_inicio: dataOpcional,
    data_fim: dataOpcional,
    status: z.enum(STATUS_COMPETICAO),
    colocacao_final: z.string().trim().max(60, "Texto muito longo."),
    observacoes: z.string().trim().max(1000, "Texto muito longo."),
  })
  .refine(
    (d) => !d.data_inicio || !d.data_fim || d.data_fim >= d.data_inicio,
    { message: "O fim não pode ser antes do início.", path: ["data_fim"] },
  );

export type ValoresCompeticao = z.infer<typeof competicaoSchema>;

export function valoresVaziosCompeticao(): ValoresCompeticao {
  return {
    nome: "",
    temporada: String(new Date().getFullYear()),
    tipo: "",
    organizador: "",
    data_inicio: "",
    data_fim: "",
    status: "em_andamento",
    colocacao_final: "",
    observacoes: "",
  };
}

export function paraFormularioCompeticao(c: Competicao): ValoresCompeticao {
  return {
    nome: c.nome,
    temporada: String(c.temporada),
    tipo: c.tipo ?? "",
    organizador: c.organizador ?? "",
    data_inicio: c.data_inicio ?? "",
    data_fim: c.data_fim ?? "",
    status: c.status,
    colocacao_final: c.colocacao_final ?? "",
    observacoes: c.observacoes ?? "",
  };
}

export function paraBancoCompeticao(v: ValoresCompeticao) {
  const ouNull = (s: string) => (s === "" ? null : s);
  return {
    nome: v.nome,
    temporada: Number(v.temporada),
    tipo: ouNull(v.tipo),
    organizador: ouNull(v.organizador),
    data_inicio: ouNull(v.data_inicio),
    data_fim: ouNull(v.data_fim),
    status: v.status,
    colocacao_final: ouNull(v.colocacao_final),
    observacoes: ouNull(v.observacoes),
  };
}
