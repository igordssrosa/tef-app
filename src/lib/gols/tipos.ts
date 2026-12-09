import { z } from "zod";
import { ehUuid } from "@/lib/utils";

/**
 * Tipos, rótulos e validação dos gols (súmula).
 * Usado no servidor e no navegador.
 */

export const TIPOS_GOL = ["normal", "penalti", "falta", "contra_a_favor"] as const;
export type TipoGol = (typeof TIPOS_GOL)[number];

export const ROTULO_TIPO_GOL: Record<TipoGol, string> = {
  normal: "Normal",
  penalti: "Pênalti",
  falta: "Falta",
  contra_a_favor: "Gol contra a favor",
};

/** Tipos que dá para escolher no +1 de um jogador. */
export const TIPOS_GOL_JOGADOR = ["normal", "penalti", "falta"] as const;

export type Gol = {
  id: string;
  jogo_id: string;
  /** null = gol contra a favor do TEF. */
  membro_id: string | null;
  tipo: TipoGol;
  minuto: number | null;
  /** Quem deu o passe (só em gol normal). */
  assistencia_id: string | null;
  created_at: string;
};

export const COLUNAS_GOL = "id, jogo_id, membro_id, tipo, minuto, assistencia_id, created_at";

/** Ordem da súmula: pelo minuto (quem não tem minuto vai pro fim), depois pela hora do lançamento. */
export function ordenarGols<T extends Pick<Gol, "minuto" | "created_at">>(gols: T[]) {
  return [...gols].sort(
    (a, b) =>
      (a.minuto ?? 999) - (b.minuto ?? 999) || a.created_at.localeCompare(b.created_at),
  );
}

/** "23'", "pênalti", "falta, 40'" (ou "" se não tem detalhe). */
export function detalheGol(g: Pick<Gol, "tipo" | "minuto">) {
  const partes: string[] = [];
  if (g.tipo === "penalti") partes.push("pênalti");
  if (g.tipo === "falta") partes.push("falta");
  if (g.minuto !== null) partes.push(`${g.minuto}'`);
  return partes.join(", ");
}

// ---------------------------------------------------------------------
// Lançar gol (+1)
// ---------------------------------------------------------------------

/** Minuto do gol: opcional, de 0 a 150. */
export const minutoGolSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (/^\d{1,3}$/.test(v) && Number(v) <= 150),
    "Minuto de 0 a 150.",
  );

/**
 * Valores do +1 (textos, como vêm da tela). A mesma validação roda no
 * navegador e na Server Action; o banco tem as mesmas regras como CHECK
 * e trigger (última linha de defesa).
 */
export const golSchema = z
  .object({
    jogo_id: z.string().refine(ehUuid, "Jogo inválido."),
    /** "" = gol contra a favor. */
    membro_id: z.string().refine((v) => v === "" || ehUuid(v), "Jogador inválido."),
    tipo: z.enum(TIPOS_GOL),
    minuto: minutoGolSchema,
    /** "" = sem assistência. */
    assistencia_id: z
      .string()
      .refine((v) => v === "" || ehUuid(v), "Assistência inválida.")
      .default(""),
  })
  .refine((d) => (d.tipo === "contra_a_favor") === (d.membro_id === ""), {
    message: "Gol contra a favor não tem autor; os outros precisam de um jogador.",
    path: ["tipo"],
  })
  .refine((d) => d.assistencia_id === "" || d.tipo === "normal", {
    message: "Só gol normal tem assistência.",
    path: ["assistencia_id"],
  })
  .refine((d) => d.assistencia_id === "" || d.assistencia_id !== d.membro_id, {
    message: "O autor do gol não pode dar a própria assistência.",
    path: ["assistencia_id"],
  });

export type ValoresGol = z.infer<typeof golSchema>;

/** Valores do +1 → linha do banco. */
export function paraBancoGol(v: ValoresGol) {
  return {
    jogo_id: v.jogo_id,
    membro_id: v.membro_id === "" ? null : v.membro_id,
    tipo: v.tipo,
    minuto: v.minuto === "" ? null : Number(v.minuto),
    assistencia_id: v.assistencia_id === "" ? null : v.assistencia_id,
  };
}
