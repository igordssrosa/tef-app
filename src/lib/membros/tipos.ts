import { z } from "zod";

/**
 * Tipos, rótulos e validação do elenco. Usado no servidor e no navegador.
 */

export const POSICOES = [
  "goleiro",
  "zagueiro",
  "lateral",
  "volante",
  "meia",
  "atacante",
] as const;

export type Posicao = (typeof POSICOES)[number];

export const ROTULO_POSICAO: Record<Posicao, string> = {
  goleiro: "Goleiro",
  zagueiro: "Zagueiro",
  lateral: "Lateral",
  volante: "Volante",
  meia: "Meia",
  atacante: "Atacante",
};

/** O que o público vê (view membros_publico). */
export type MembroPublico = {
  id: string;
  nome: string;
  apelido: string | null;
  foto_url: string | null;
  eh_jogador: boolean;
  eh_diretor: boolean;
  cargo_diretoria: string | null;
  posicao: Posicao | null;
  numero_camisa: number | null;
  ativo: boolean;
};

/** Dados pessoais: só a diretoria (tabela membros). */
export type DadosPessoais = {
  data_nascimento: string | null;
  telefone: string | null;
  data_entrada: string | null;
  isento_mensalidade: boolean;
  observacoes: string | null;
};

export type Membro = MembroPublico & DadosPessoais;

export const COLUNAS_PUBLICAS =
  "id, nome, apelido, foto_url, eh_jogador, eh_diretor, cargo_diretoria, posicao, numero_camisa, ativo";

/** Nome que aparece no site: o apelido, se houver. */
export function nomeExibicao(m: Pick<MembroPublico, "nome" | "apelido">) {
  return m.apelido?.trim() || m.nome;
}

/** "João da Silva" → "JS" (para quando não há foto). */
export function iniciais(texto: string) {
  const partes = texto.trim().split(/\s+/).filter(Boolean);
  const letras =
    partes.length > 1
      ? partes[0][0] + partes[partes.length - 1][0]
      : (partes[0] ?? "?").slice(0, 2);
  return letras.toUpperCase();
}

// ---------------------------------------------------------------------
// Formulário
// ---------------------------------------------------------------------

const dataOpcional = z
  .string()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.");

/**
 * Valores do formulário (como vêm dos campos: textos e liga/desliga).
 * A mesma validação roda no navegador (react-hook-form) e na Server Action.
 */
export const membroSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(1, "Informe o nome.")
      .max(100, "Nome muito longo."),
    apelido: z.string().trim().max(40, "Apelido muito longo."),
    eh_jogador: z.boolean(),
    eh_diretor: z.boolean(),
    cargo_diretoria: z.string().trim().max(60, "Cargo muito longo."),
    posicao: z.union([z.enum(POSICOES), z.literal("")]),
    numero_camisa: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || (/^\d{1,2}$/.test(v) && Number(v) <= 99),
        "Número de 0 a 99.",
      ),
    data_nascimento: dataOpcional,
    telefone: z.string().trim().max(30, "Telefone muito longo."),
    data_entrada: dataOpcional,
    isento_mensalidade: z.boolean(),
    observacoes: z.string().trim().max(1000, "Observações muito longas."),
    ativo: z.boolean(),
  })
  .refine((d) => d.eh_jogador || d.eh_diretor, {
    message: "Marque se é jogador, diretor ou os dois.",
    path: ["eh_jogador"],
  });

export type ValoresMembro = z.infer<typeof membroSchema>;

export const VALORES_VAZIOS: ValoresMembro = {
  nome: "",
  apelido: "",
  eh_jogador: true,
  eh_diretor: false,
  cargo_diretoria: "",
  posicao: "",
  numero_camisa: "",
  data_nascimento: "",
  telefone: "",
  data_entrada: "",
  isento_mensalidade: false,
  observacoes: "",
  ativo: true,
};

/** Membro do banco → valores do formulário (null vira ""). */
export function paraFormulario(m: Membro): ValoresMembro {
  return {
    nome: m.nome,
    apelido: m.apelido ?? "",
    eh_jogador: m.eh_jogador,
    eh_diretor: m.eh_diretor,
    cargo_diretoria: m.cargo_diretoria ?? "",
    posicao: m.posicao ?? "",
    numero_camisa: m.numero_camisa?.toString() ?? "",
    data_nascimento: m.data_nascimento ?? "",
    telefone: m.telefone ?? "",
    data_entrada: m.data_entrada ?? "",
    isento_mensalidade: m.isento_mensalidade,
    observacoes: m.observacoes ?? "",
    ativo: m.ativo,
  };
}

/**
 * Valores do formulário → linha do banco ("" vira null).
 * Quem não é jogador não guarda posição/número; quem não é diretor, cargo.
 */
export function paraBanco(v: ValoresMembro) {
  const ouNull = (s: string) => (s === "" ? null : s);
  return {
    nome: v.nome,
    apelido: ouNull(v.apelido),
    eh_jogador: v.eh_jogador,
    eh_diretor: v.eh_diretor,
    cargo_diretoria: v.eh_diretor ? ouNull(v.cargo_diretoria) : null,
    posicao: v.eh_jogador ? ouNull(v.posicao) : null,
    numero_camisa:
      v.eh_jogador && v.numero_camisa !== "" ? Number(v.numero_camisa) : null,
    data_nascimento: ouNull(v.data_nascimento),
    telefone: ouNull(v.telefone),
    data_entrada: ouNull(v.data_entrada),
    isento_mensalidade: v.isento_mensalidade,
    observacoes: ouNull(v.observacoes),
    ativo: v.ativo,
  };
}
