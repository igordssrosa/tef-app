import { z } from "zod";
import { ehUuid } from "@/lib/utils";

/**
 * Tipos, rótulos e validação de jogos e adversários.
 * Usado no servidor e no navegador.
 */

export const TIPOS_JOGO = ["amistoso", "oficial"] as const;
export type TipoJogo = (typeof TIPOS_JOGO)[number];
export const ROTULO_TIPO_JOGO: Record<TipoJogo, string> = {
  amistoso: "Amistoso",
  oficial: "Oficial",
};

export const MANDOS = ["casa", "fora", "neutro"] as const;
export type Mando = (typeof MANDOS)[number];
export const ROTULO_MANDO: Record<Mando, string> = {
  casa: "Em casa",
  fora: "Fora de casa",
  neutro: "Campo neutro",
};

export const STATUS_JOGO = [
  "agendado",
  "realizado",
  "cancelado",
  "wo_vitoria",
  "wo_derrota",
] as const;
export type StatusJogo = (typeof STATUS_JOGO)[number];
export const ROTULO_STATUS_JOGO: Record<StatusJogo, string> = {
  agendado: "Agendado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  wo_vitoria: "W.O. a favor",
  wo_derrota: "W.O. contra",
};

export type Resultado = "V" | "E" | "D";
export const ROTULO_RESULTADO: Record<Resultado, string> = {
  V: "Vitória",
  E: "Empate",
  D: "Derrota",
};

export type Adversario = {
  id: string;
  nome: string;
  cidade: string | null;
  escudo_url: string | null;
};

/** Colunas de adversário que o visitante pode ler (grant da 0008). */
export const COLUNAS_ADVERSARIO = "id, nome, cidade, escudo_url";

/** Um jogo como o público vê (view jogos_publico). */
export type JogoPublico = {
  id: string;
  data: string;
  horario: string | null;
  local: string | null;
  mando: Mando | null;
  tipo: TipoJogo;
  fase: string | null;
  status: StatusJogo;
  gols_pro: number | null;
  gols_contra: number | null;
  penaltis_pro: number | null;
  penaltis_contra: number | null;
  temporada: number;
  /** Calculado no banco; null = agendado ou cancelado. */
  resultado: Resultado | null;
  adversario_id: string;
  adversario_nome: string;
  adversario_escudo_url: string | null;
  competicao_id: string | null;
  competicao_nome: string | null;
};

export const COLUNAS_JOGO_PUBLICO =
  "id, data, horario, local, mando, tipo, fase, status, gols_pro, gols_contra, penaltis_pro, penaltis_contra, temporada, resultado, adversario_id, adversario_nome, adversario_escudo_url, competicao_id, competicao_nome";

/** Um jogo como está na tabela (só a diretoria lê). */
export type Jogo = {
  id: string;
  data: string;
  horario: string | null;
  local: string | null;
  mando: Mando | null;
  adversario_id: string;
  tipo: TipoJogo;
  competicao_id: string | null;
  fase: string | null;
  status: StatusJogo;
  gols_pro: number | null;
  gols_contra: number | null;
  penaltis_pro: number | null;
  penaltis_contra: number | null;
  observacoes_internas: string | null;
};

export const COLUNAS_JOGO =
  "id, data, horario, local, mando, adversario_id, tipo, competicao_id, fase, status, gols_pro, gols_contra, penaltis_pro, penaltis_contra, observacoes_internas";

// ---------------------------------------------------------------------
// Textos prontos
// ---------------------------------------------------------------------

/** "venceu nos pênaltis por 4 x 3" (ou null se não teve disputa). */
export function textoPenaltis(
  j: Pick<JogoPublico, "penaltis_pro" | "penaltis_contra">,
) {
  if (j.penaltis_pro === null || j.penaltis_contra === null) return null;
  const venceu = j.penaltis_pro > j.penaltis_contra;
  return `${venceu ? "Venceu" : "Perdeu"} nos pênaltis por ${j.penaltis_pro} x ${j.penaltis_contra}`;
}

/** Filtros da lista de jogos (vazio = todos), como ficam no endereço. */
export type FiltrosJogos = {
  temporada?: string;
  tipo?: string;
  competicao?: string;
  resultado?: string;
};

/** Aplica os filtros da tela /jogos (a tela e o relatório usam a mesma regra). */
export function filtrarJogos<T extends JogoPublico>(jogos: T[], f: FiltrosJogos): T[] {
  return jogos.filter(
    (j) =>
      (!f.temporada || String(j.temporada) === f.temporada) &&
      (!f.tipo || j.tipo === f.tipo) &&
      (!f.competicao || j.competicao_id === f.competicao) &&
      (!f.resultado || j.resultado === f.resultado),
  );
}

/** Jogo ainda vai acontecer? (agendado) */
export function ehFuturo(j: Pick<JogoPublico, "status">) {
  return j.status === "agendado";
}

/** "TEF 3 x 1 Unidos FC", "TEF x Unidos FC" (sem placar). */
export function textoConfronto(
  j: Pick<JogoPublico, "status" | "gols_pro" | "gols_contra" | "adversario_nome">,
) {
  if (j.status === "realizado") {
    return `TEF ${j.gols_pro} x ${j.gols_contra} ${j.adversario_nome}`;
  }
  return `TEF x ${j.adversario_nome}`;
}

// ---------------------------------------------------------------------
// Campanha (V-E-D, gols) de uma lista de jogos
// ---------------------------------------------------------------------

export type Campanha = {
  jogos: number;
  v: number;
  e: number;
  d: number;
  gp: number;
  gc: number;
  saldo: number;
  /** (V*3 + E) / (jogos*3) * 100, ou null sem jogos. */
  aproveitamento: number | null;
};

/**
 * Conta só jogos com resultado (realizado ou W.O.). W.O. conta V/D,
 * mas não soma gols (o banco nem guarda placar de W.O.).
 */
export function calcularCampanha(
  jogos: Pick<JogoPublico, "resultado" | "gols_pro" | "gols_contra">[],
): Campanha {
  const c = { jogos: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  for (const j of jogos) {
    if (!j.resultado) continue;
    c.jogos++;
    if (j.resultado === "V") c.v++;
    else if (j.resultado === "E") c.e++;
    else c.d++;
    c.gp += j.gols_pro ?? 0;
    c.gc += j.gols_contra ?? 0;
  }
  return {
    ...c,
    saldo: c.gp - c.gc,
    aproveitamento: calcularAproveitamento(c.v, c.e, c.jogos),
  };
}

/** (V*3 + E) / (jogos*3) * 100, com uma casa decimal; null sem jogos. */
export function calcularAproveitamento(v: number, e: number, jogos: number) {
  return jogos ? Math.round(((v * 3 + e) / (jogos * 3)) * 1000) / 10 : null;
}

// ---------------------------------------------------------------------
// Formulário do jogo
// ---------------------------------------------------------------------

const placar = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{1,2}$/.test(v), "Use um número de 0 a 99.");

const idOpcional = z
  .string()
  .refine((v) => v === "" || ehUuid(v), "Opção inválida.");

/**
 * Valores do formulário (textos, como vêm dos campos).
 * A mesma validação roda no navegador e na Server Action; o banco tem
 * as mesmas regras como CHECK (última linha de defesa).
 */
export const jogoSchema = z
  .object({
    data: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data."),
    horario: z
      .string()
      .refine((v) => v === "" || /^\d{2}:\d{2}$/.test(v), "Horário inválido."),
    local: z.string().trim().max(100, "Local muito longo."),
    mando: z.union([z.enum(MANDOS), z.literal("")]),
    adversario_id: z
      .string()
      .refine((v) => ehUuid(v), "Escolha o adversário."),
    tipo: z.enum(TIPOS_JOGO),
    competicao_id: idOpcional,
    fase: z.string().trim().max(60, "Fase muito longa."),
    status: z.enum(STATUS_JOGO),
    gols_pro: placar,
    gols_contra: placar,
    teve_penaltis: z.boolean(),
    penaltis_pro: placar,
    penaltis_contra: placar,
    observacoes_internas: z.string().trim().max(2000, "Texto muito longo."),
  })
  .superRefine((d, ctx) => {
    const erro = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });

    if (d.tipo === "oficial" && !d.competicao_id) {
      erro("competicao_id", "Jogo oficial precisa de uma competição.");
    }
    if (d.status !== "realizado") return;

    if (d.gols_pro === "") erro("gols_pro", "Informe os gols do TEF.");
    if (d.gols_contra === "") erro("gols_contra", "Informe os gols do adversário.");
    if (!d.teve_penaltis) return;

    if (d.gols_pro !== d.gols_contra) {
      erro("teve_penaltis", "Só tem pênaltis quando o jogo termina empatado.");
    }
    if (d.penaltis_pro === "") erro("penaltis_pro", "Informe os pênaltis do TEF.");
    if (d.penaltis_contra === "") erro("penaltis_contra", "Informe os do adversário.");
    if (d.penaltis_pro !== "" && d.penaltis_pro === d.penaltis_contra) {
      erro("penaltis_contra", "Na disputa de pênaltis alguém vence.");
    }
  });

export type ValoresJogo = z.infer<typeof jogoSchema>;

export function valoresVaziosJogo(
  inicial: Partial<ValoresJogo> = {},
): ValoresJogo {
  return {
    data: "",
    horario: "",
    local: "",
    mando: "casa",
    adversario_id: "",
    tipo: "amistoso",
    competicao_id: "",
    fase: "",
    status: "agendado",
    gols_pro: "",
    gols_contra: "",
    teve_penaltis: false,
    penaltis_pro: "",
    penaltis_contra: "",
    observacoes_internas: "",
    ...inicial,
  };
}

/** Jogo do banco → valores do formulário (null vira ""). */
export function paraFormularioJogo(j: Jogo): ValoresJogo {
  const texto = (n: number | null) => n?.toString() ?? "";
  return {
    data: j.data,
    horario: j.horario?.slice(0, 5) ?? "", // "16:30:00" → "16:30"
    local: j.local ?? "",
    mando: j.mando ?? "",
    adversario_id: j.adversario_id,
    tipo: j.tipo,
    competicao_id: j.competicao_id ?? "",
    fase: j.fase ?? "",
    status: j.status,
    gols_pro: texto(j.gols_pro),
    gols_contra: texto(j.gols_contra),
    teve_penaltis: j.penaltis_pro !== null,
    penaltis_pro: texto(j.penaltis_pro),
    penaltis_contra: texto(j.penaltis_contra),
    observacoes_internas: j.observacoes_internas ?? "",
  };
}

/**
 * Valores do formulário → linha do banco. Limpa o que não se aplica:
 * amistoso não tem competição; só jogo realizado tem placar; só empate
 * com disputa marcada tem pênaltis.
 */
export function paraBancoJogo(v: ValoresJogo) {
  const ouNull = (s: string) => (s === "" ? null : s);
  const numero = (s: string) => (s === "" ? null : Number(s));
  const oficial = v.tipo === "oficial";
  const realizado = v.status === "realizado";
  const penaltis = realizado && v.teve_penaltis && v.gols_pro === v.gols_contra;
  return {
    data: v.data,
    horario: ouNull(v.horario),
    local: ouNull(v.local),
    mando: ouNull(v.mando),
    adversario_id: v.adversario_id,
    tipo: v.tipo,
    competicao_id: oficial ? ouNull(v.competicao_id) : null,
    fase: oficial ? ouNull(v.fase) : null,
    status: v.status,
    gols_pro: realizado ? numero(v.gols_pro) : null,
    gols_contra: realizado ? numero(v.gols_contra) : null,
    penaltis_pro: penaltis ? numero(v.penaltis_pro) : null,
    penaltis_contra: penaltis ? numero(v.penaltis_contra) : null,
    observacoes_internas: ouNull(v.observacoes_internas),
  };
}

// ---------------------------------------------------------------------
// Cadastro rápido de adversário
// ---------------------------------------------------------------------

export const adversarioSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, "Informe o nome do time.")
    .max(60, "Nome muito longo."),
  cidade: z.string().trim().max(60, "Cidade muito longa."),
});

export type ValoresAdversario = z.infer<typeof adversarioSchema>;
