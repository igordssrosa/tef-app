import { z } from "zod";
import type { Papel } from "@/lib/sessao";

/** Nome e escudo do time (públicos: site, ícone do app, prévia no WhatsApp). */
export type Clube = {
  nome: string;
  escudoUrl: string | null;
};

export const NOME_PADRAO = "TEF Futebol Clube";

/** Ajustes que só a diretoria vê (o admin edita). */
export type AjustesClube = Clube & {
  valorMensalidade: number | null;
  diaVencimento: number | null;
};

/** Uma linha de listar_usuarios(). */
export type Usuario = {
  id: string;
  email: string;
  papel: Papel;
  membro_id: string | null;
  membro_nome: string | null;
  ultimo_acesso: string | null; // null = convite ainda não aceito
  criado_em: string;
};

export const PAPEIS: Papel[] = ["admin", "diretor", "tesoureiro"];

export const ROTULO_PAPEL: Record<Papel, string> = {
  admin: "Admin",
  diretor: "Diretor",
  tesoureiro: "Tesoureiro",
};

export const DESCRICAO_PAPEL: Record<Papel, string> = {
  admin: "Tudo, inclusive usuários e configurações",
  diretor: "Edita jogos, gols e elenco; vê o financeiro",
  tesoureiro: "Igual diretor e também edita o financeiro",
};

const papelSchema = z.enum(["admin", "diretor", "tesoureiro"], {
  error: "Escolha um papel.",
});

/** Membro do elenco ligado ao login (opcional). "" vira null. */
const membroSchema = z
  .union([z.uuid(), z.literal("")])
  .transform((v) => v || null);

export const ajustesSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome do time.").max(60, "Nome muito longo."),
  valorMensalidade: z.coerce
    .number({ error: "Informe o valor." })
    .min(0, "O valor não pode ser negativo.")
    .max(10000, "Valor alto demais."),
  diaVencimento: z.coerce
    .number({ error: "Informe o dia." })
    .int("Use um dia inteiro.")
    .min(1, "Dia entre 1 e 28.")
    .max(28, "Dia entre 1 e 28 (todo mês tem)."),
});

export const novoUsuarioSchema = z.object({
  email: z.email("E-mail inválido.").trim().toLowerCase(),
  papel: papelSchema,
  membroId: membroSchema,
  // Vazia = envia convite por e-mail. Preenchida = cria o login com ela.
  senha: z
    .string()
    .refine((s) => s === "" || s.length >= 8, "A senha provisória precisa de 8 caracteres ou mais."),
});

export const alterarUsuarioSchema = z.object({
  id: z.uuid(),
  papel: papelSchema,
  membroId: membroSchema,
});
