/**
 * Modelo único de relatório. Cada relatório (mensalidades, caixa, jogos,
 * artilharia) monta um objeto `Relatorio`; o mesmo objeto vira PDF
 * (lib/relatorios/pdf.tsx) ou Excel (lib/relatorios/excel.ts).
 * Assim os dois formatos sempre mostram exatamente os mesmos dados.
 */

export const FORMATOS = ["pdf", "xlsx"] as const;
export type Formato = (typeof FORMATOS)[number];

/** Como formatar a coluna (no Excel vira formato de célula de verdade). */
export type TipoColuna = "texto" | "inteiro" | "moeda" | "data" | "percentual";

export type Coluna = {
  titulo: string;
  tipo: TipoColuna;
  /** Peso da largura no PDF e largura aproximada (em caracteres) no Excel. */
  largura: number;
};

/** Valor de uma célula: data no formato do banco ("2026-12-14"), número ou texto. */
export type Celula = string | number | null;

export type Tabela = {
  titulo: string;
  colunas: Coluna[];
  linhas: Celula[][];
  /** Linha final em negrito (ex.: total). */
  total?: Celula[];
  /** Texto quando não há linhas. */
  vazio: string;
};

export type Relatorio = {
  /** Ex.: "Mensalidades" */
  titulo: string;
  /** Ex.: "dezembro de 2026" ou "Temporada 2026 · Oficiais" */
  subtitulo: string;
  /** Nome do arquivo sem extensão (só letras simples, números e hífen). */
  arquivo: string;
  /** Números em destaque no topo (ex.: Arrecadado: R$ 200,00). */
  resumo: { rotulo: string; valor: string }[];
  tabelas: Tabela[];
};

/** Lê o ?formato= (padrão: pdf). */
export function lerFormato(valor: string | null): Formato {
  return valor === "xlsx" ? "xlsx" : "pdf";
}

/** "Copa Verão 2026!" → "copa-verao-2026" (nome de arquivo seguro). */
export function paraNomeArquivo(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
