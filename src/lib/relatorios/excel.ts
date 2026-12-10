import "server-only";
import ExcelJS from "exceljs";
import type { Celula, Relatorio, Tabela, TipoColuna } from "./modelo";

/*
 * Relatório → planilha do Excel (.xlsx).
 * Uma aba "Resumo" (números em destaque, como texto já formatado) e uma
 * aba por tabela. Nas tabelas, moeda, data e porcentagem ficam como
 * número/data de verdade (com formato), então dá para somar e filtrar.
 */

const AZUL = "FF1157AF";
const BRANCO = "FFFFFFFF";

const FORMATO_CELULA: Partial<Record<TipoColuna, string>> = {
  moeda: '"R$" #,##0.00;-"R$" #,##0.00',
  data: "dd/mm/yyyy",
  inteiro: "0",
  percentual: "0.0%",
};

/** Converte o valor do relatório no valor que vai para a célula. */
function valorCelula(valor: Celula, tipo: TipoColuna): ExcelJS.CellValue {
  if (valor === null || valor === "") return null;
  if (tipo === "data" && typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    // Meia-noite em UTC: o Excel não tem fuso, então a data fica exata.
    return new Date(`${valor}T00:00:00Z`);
  }
  if (tipo === "percentual" && typeof valor === "number") return valor / 100;
  return valor;
}

/** Nome de aba: até 31 caracteres e sem \ / ? * [ ] : */
function nomeAba(titulo: string, usados: Set<string>) {
  const base = titulo.replace(/[\\/?*[\]:]/g, "").slice(0, 28) || "Planilha";
  let nome = base;
  for (let i = 2; usados.has(nome); i++) nome = `${base} ${i}`;
  usados.add(nome);
  return nome;
}

/** Título e subtítulo no topo da aba. */
function escreverTopo(aba: ExcelJS.Worksheet, titulo: string, subtitulo: string) {
  aba.addRow([titulo]).font = { bold: true, size: 14, color: { argb: AZUL } };
  aba.addRow([subtitulo]).font = { italic: true };
  aba.addRow([]);
}

/** Aba "Resumo": os números em destaque, um por linha. */
function escreverResumo(aba: ExcelJS.Worksheet, rel: Relatorio) {
  aba.columns = [{ width: 24 }, { width: 18 }];
  escreverTopo(aba, rel.titulo, rel.subtitulo);
  for (const r of rel.resumo) aba.addRow([r.rotulo, r.valor]).getCell(1).font = { bold: true };
}

function escreverTabela(aba: ExcelJS.Worksheet, rel: Relatorio, tabela: Tabela) {
  aba.columns = tabela.colunas.map((c) => ({ width: Math.max(c.largura, c.titulo.length + 2) }));
  // "Artilharia: Assistências"; sem repetir quando o nome é o mesmo.
  const titulo =
    rel.tabelas.length === 1 || tabela.titulo === rel.titulo ? rel.titulo : `${rel.titulo}: ${tabela.titulo}`;
  escreverTopo(aba, titulo, rel.subtitulo);

  // Títulos das colunas
  const cabecalho = aba.addRow(tabela.colunas.map((c) => c.titulo));
  cabecalho.eachCell((cel) => {
    cel.font = { bold: true, color: { argb: BRANCO } };
    cel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } };
  });
  // Cabeçalho fixo ao rolar a planilha
  aba.views = [{ state: "frozen", ySplit: cabecalho.number }];

  const adicionar = (linha: Celula[]) => {
    const row = aba.addRow(linha.map((v, i) => valorCelula(v, tabela.colunas[i].tipo)));
    tabela.colunas.forEach((c, i) => {
      const formato = FORMATO_CELULA[c.tipo];
      if (formato) row.getCell(i + 1).numFmt = formato;
    });
    return row;
  };

  if (tabela.linhas.length === 0) aba.addRow([tabela.vazio]).font = { italic: true };
  for (const linha of tabela.linhas) adicionar(linha);
  if (tabela.total) {
    const total = adicionar(tabela.total);
    total.font = { bold: true };
    total.eachCell((cel) => {
      cel.border = { top: { style: "thin" } };
    });
  }
}

export async function gerarExcel(rel: Relatorio): Promise<ArrayBuffer> {
  const livro = new ExcelJS.Workbook();
  livro.creator = "Central da Diretoria";
  livro.created = new Date();

  const usados = new Set<string>();
  if (rel.resumo.length > 0) escreverResumo(livro.addWorksheet(nomeAba("Resumo", usados)), rel);
  for (const tabela of rel.tabelas) {
    escreverTabela(livro.addWorksheet(nomeAba(tabela.titulo, usados)), rel, tabela);
  }

  const buffer = await livro.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}
