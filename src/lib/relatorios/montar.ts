import { ROTULO_CATEGORIA, arredondar, resumirCaixa, type Categoria, type ItemCaixa, type Saldo } from "@/lib/caixa/tipos";
import type { Competicao } from "@/lib/competicoes/tipos";
import {
  ROTULO_FORMA,
  ROTULO_SITUACAO,
  formatarReais,
  rotuloMes,
  somarMes,
  type Mensalidade,
} from "@/lib/financeiro/tipos";
import {
  ROTULO_MANDO,
  ROTULO_RESULTADO,
  ROTULO_STATUS_JOGO,
  ROTULO_TIPO_JOGO,
  TIPOS_JOGO,
  calcularCampanha,
  type FiltrosJogos,
  type JogoPublico,
  type Resultado,
  type TipoJogo,
} from "@/lib/jogos/tipos";
import type { Campanha } from "@/lib/jogos/tipos";
import type { ItemRanking } from "@/lib/estatisticas/tipos";
import { ehUuid } from "@/lib/utils";
import { paraNomeArquivo, type Celula, type Relatorio, type Tabela } from "./modelo";

/*
 * Montagem de cada relatório. Funções puras: recebem os dados já lidos do
 * banco e devolvem o Relatorio (que vira PDF ou Excel).
 */

// ---------------------------------------------------------------------
// Filtros que vêm do endereço (?temporada=&tipo=&competicao=&resultado=)
// ---------------------------------------------------------------------

const RESULTADOS: Resultado[] = ["V", "E", "D"];

/** Lê os filtros do endereço; valor estranho é ignorado (vira "todos"). */
export function lerFiltros(sp: URLSearchParams): FiltrosJogos {
  const temporada = sp.get("temporada") ?? "";
  const tipo = sp.get("tipo") ?? "";
  const competicao = sp.get("competicao") ?? "";
  const resultado = sp.get("resultado") ?? "";
  return {
    temporada: /^\d{4}$/.test(temporada) ? temporada : undefined,
    tipo: (TIPOS_JOGO as readonly string[]).includes(tipo) ? tipo : undefined,
    // Amistoso não tem competição (igual à tela).
    competicao: ehUuid(competicao) && tipo !== "amistoso" ? competicao : undefined,
    resultado: (RESULTADOS as string[]).includes(resultado) ? resultado : undefined,
  };
}

/** "Temporada 2026 · Oficiais · Copa Verão" (o que está filtrado). */
function descreverFiltros(f: FiltrosJogos, competicoes: Pick<Competicao, "id" | "nome">[]) {
  const partes = [f.temporada ? `Temporada ${f.temporada}` : "Todas as temporadas"];
  if (f.tipo) partes.push(`${ROTULO_TIPO_JOGO[f.tipo as TipoJogo]}s`);
  const competicao = f.competicao && competicoes.find((c) => c.id === f.competicao);
  if (competicao) partes.push(competicao.nome);
  if (f.resultado) partes.push(`${ROTULO_RESULTADO[f.resultado as Resultado]}s`);
  return partes.join(" · ");
}

/** "tef-jogos-2026-oficial" */
function nomeComFiltros(base: string, f: FiltrosJogos, competicoes: Pick<Competicao, "id" | "nome">[]) {
  const competicao = f.competicao && competicoes.find((c) => c.id === f.competicao);
  return paraNomeArquivo(
    ["tef", base, f.temporada ?? "todas", f.tipo, competicao ? competicao.nome : null, f.resultado]
      .filter(Boolean)
      .join("-"),
  );
}

function nomeJogador(m: { nome: string; apelido: string | null }) {
  return m.apelido && m.apelido !== m.nome ? `${m.apelido} (${m.nome})` : m.nome;
}

// ---------------------------------------------------------------------
// Mensalidades do mês
// ---------------------------------------------------------------------

export function relatorioMensalidades(mes: string, itens: Mensalidade[]): Relatorio {
  const t = somarMes(itens);
  const devendo = itens.filter((m) => m.situacao === "pendente" || m.situacao === "atrasado");

  const todas: Tabela = {
    titulo: "Mensalidades",
    colunas: [
      { titulo: "Jogador", tipo: "texto", largura: 30 },
      { titulo: "Valor", tipo: "moeda", largura: 11 },
      { titulo: "Situação", tipo: "texto", largura: 10 },
      { titulo: "Pago em", tipo: "data", largura: 11 },
      { titulo: "Forma", tipo: "texto", largura: 10 },
    ],
    linhas: itens.map((m) => [
      nomeJogador(m),
      m.valor,
      ROTULO_SITUACAO[m.situacao],
      m.data_pagamento,
      m.forma_pagamento ? ROTULO_FORMA[m.forma_pagamento] : null,
    ]),
    total: itens.length ? ["Total arrecadado", arredondar(t.arrecadado), null, null, null] : undefined,
    vazio: "As mensalidades deste mês ainda não foram geradas.",
  };

  const emAberto: Tabela = {
    titulo: "Quem ainda não pagou",
    colunas: [
      { titulo: "Jogador", tipo: "texto", largura: 30 },
      { titulo: "Valor", tipo: "moeda", largura: 11 },
      { titulo: "Vencimento", tipo: "data", largura: 11 },
      { titulo: "Situação", tipo: "texto", largura: 10 },
    ],
    linhas: devendo.map((m) => [nomeJogador(m), m.valor, m.vencimento, ROTULO_SITUACAO[m.situacao]]),
    total: devendo.length ? ["Total em aberto", arredondar(t.emAberto), null, null] : undefined,
    vazio: "Ninguém devendo neste mês.",
  };

  return {
    titulo: "Mensalidades",
    subtitulo: rotuloMes(mes).replace(/^./, (c) => c.toUpperCase()),
    arquivo: `tef-mensalidades-${mes}`,
    resumo: [
      { rotulo: "Arrecadado", valor: formatarReais(t.arrecadado) },
      { rotulo: "Em aberto", valor: formatarReais(t.emAberto) },
      { rotulo: "Pagaram", valor: `${t.pagos} de ${t.cobrados}` },
      { rotulo: "Atrasados", valor: String(t.atrasados) },
      { rotulo: "Isentos", valor: String(t.isentos) },
    ],
    tabelas: [todas, emAberto],
  };
}

// ---------------------------------------------------------------------
// Caixa (mês ou ano)
// ---------------------------------------------------------------------

export type PeriodoCaixa = { mes: string } | { ano: number };

export function relatorioCaixa(
  periodo: PeriodoCaixa,
  itens: ItemCaixa[],
  saldo: Saldo | null,
  /** id do jogo → "14/12/2026 · Unidos FC" */
  jogos: Map<string, string>,
): Relatorio {
  const r = resumirCaixa(itens);
  // Do mais antigo para o mais novo (como um extrato).
  const emOrdem = [...itens].sort((a, b) => a.data.localeCompare(b.data));

  const extrato: Tabela = {
    titulo: "Extrato",
    colunas: [
      { titulo: "Data", tipo: "data", largura: 10 },
      { titulo: "Categoria", tipo: "texto", largura: 13 },
      { titulo: "Descrição", tipo: "texto", largura: 30 },
      { titulo: "Jogo", tipo: "texto", largura: 18 },
      { titulo: "Entrada", tipo: "moeda", largura: 11 },
      { titulo: "Saída", tipo: "moeda", largura: 11 },
    ],
    linhas: emOrdem.map((i) => [
      i.data,
      ROTULO_CATEGORIA[i.categoria],
      i.descricao,
      i.jogo_id ? (jogos.get(i.jogo_id) ?? null) : null,
      i.tipo === "entrada" ? i.valor : null,
      i.tipo === "saida" ? i.valor : null,
    ]),
    total: itens.length ? ["Total", null, null, null, r.entradas, r.saidas] : undefined,
    vazio: "Nada entrou nem saiu neste período.",
  };

  // Entradas e saídas somadas por categoria (maior primeiro).
  const porCategoria = new Map<string, { tipo: "entrada" | "saida"; categoria: Categoria; total: number }>();
  for (const i of itens) {
    const chave = `${i.tipo}|${i.categoria}`;
    const atual = porCategoria.get(chave) ?? { tipo: i.tipo, categoria: i.categoria, total: 0 };
    atual.total += i.valor;
    porCategoria.set(chave, atual);
  }
  const categorias = [...porCategoria.values()].sort(
    (a, b) => a.tipo.localeCompare(b.tipo) || b.total - a.total,
  );

  const resumoCategorias: Tabela = {
    titulo: "Por categoria",
    colunas: [
      { titulo: "Tipo", tipo: "texto", largura: 10 },
      { titulo: "Categoria", tipo: "texto", largura: 20 },
      { titulo: "Total", tipo: "moeda", largura: 12 },
    ],
    linhas: categorias.map((c) => [
      c.tipo === "entrada" ? "Entrada" : "Saída",
      ROTULO_CATEGORIA[c.categoria],
      arredondar(c.total),
    ]),
    vazio: "Nada entrou nem saiu neste período.",
  };

  const ehMes = "mes" in periodo;
  return {
    titulo: "Caixa do time",
    subtitulo: ehMes ? rotuloMes(periodo.mes).replace(/^./, (c) => c.toUpperCase()) : `Ano de ${periodo.ano}`,
    arquivo: `tef-caixa-${ehMes ? periodo.mes : periodo.ano}`,
    resumo: [
      { rotulo: "Entradas", valor: formatarReais(r.entradas) },
      { rotulo: "Saídas", valor: formatarReais(r.saidas) },
      { rotulo: ehMes ? "Resultado do mês" : "Resultado do ano", valor: formatarReais(r.resultado) },
      ...(saldo ? [{ rotulo: "Saldo atual do caixa", valor: formatarReais(saldo.saldo) }] : []),
    ],
    tabelas: [extrato, resumoCategorias],
  };
}

// ---------------------------------------------------------------------
// Jogos e resultados
// ---------------------------------------------------------------------

function placar(j: JogoPublico): string | null {
  if (j.status === "wo_vitoria" || j.status === "wo_derrota") return "W.O.";
  if (j.status !== "realizado") return null;
  const penaltis =
    j.penaltis_pro !== null && j.penaltis_contra !== null
      ? ` (pên. ${j.penaltis_pro} x ${j.penaltis_contra})`
      : "";
  return `${j.gols_pro} x ${j.gols_contra}${penaltis}`;
}

function resumoCampanha(c: Campanha) {
  return [
    { rotulo: "Jogos", valor: String(c.jogos) },
    { rotulo: "Vitórias", valor: String(c.v) },
    { rotulo: "Empates", valor: String(c.e) },
    { rotulo: "Derrotas", valor: String(c.d) },
    { rotulo: "Gols pró", valor: String(c.gp) },
    { rotulo: "Gols contra", valor: String(c.gc) },
    {
      rotulo: "Aproveitamento",
      valor: c.aproveitamento === null ? "-" : `${c.aproveitamento.toLocaleString("pt-BR")}%`,
    },
  ];
}

export function relatorioJogos(
  /** Já filtrados. */
  jogos: JogoPublico[],
  f: FiltrosJogos,
  competicoes: Pick<Competicao, "id" | "nome">[],
): Relatorio {
  // Do mais antigo para o mais novo (a lista pública vem ao contrário).
  const emOrdem = [...jogos].sort((a, b) => a.data.localeCompare(b.data) || (a.horario ?? "").localeCompare(b.horario ?? ""));

  const tabela: Tabela = {
    titulo: "Jogos",
    colunas: [
      { titulo: "Data", tipo: "data", largura: 10 },
      { titulo: "Competição", tipo: "texto", largura: 18 },
      { titulo: "Fase", tipo: "texto", largura: 10 },
      { titulo: "Adversário", tipo: "texto", largura: 20 },
      { titulo: "Mando", tipo: "texto", largura: 11 },
      { titulo: "Placar", tipo: "texto", largura: 14 },
      { titulo: "Resultado", tipo: "texto", largura: 11 },
    ],
    linhas: emOrdem.map((j): Celula[] => [
      j.data,
      j.competicao_nome ?? ROTULO_TIPO_JOGO[j.tipo],
      j.fase,
      j.adversario_nome,
      j.mando ? ROTULO_MANDO[j.mando] : null,
      placar(j),
      j.resultado ? ROTULO_RESULTADO[j.resultado] : ROTULO_STATUS_JOGO[j.status],
    ]),
    vazio: "Nenhum jogo com esses filtros.",
  };

  return {
    titulo: "Jogos e resultados",
    subtitulo: descreverFiltros(f, competicoes),
    arquivo: nomeComFiltros("jogos", f, competicoes),
    resumo: resumoCampanha(calcularCampanha(jogos)),
    tabelas: [tabela],
  };
}

// ---------------------------------------------------------------------
// Artilharia e assistências
// ---------------------------------------------------------------------

function tabelaRanking(titulo: string, coluna: string, itens: ItemRanking[], vazio: string): Tabela {
  return {
    titulo,
    colunas: [
      { titulo: "Pos.", tipo: "inteiro", largura: 5 },
      { titulo: "Jogador", tipo: "texto", largura: 34 },
      { titulo: coluna, tipo: "inteiro", largura: 10 },
    ],
    linhas: itens.map((i) => [i.posicao, nomeJogador(i), i.total]),
    vazio,
  };
}

export function relatorioArtilharia(
  artilheiros: ItemRanking[],
  garcons: ItemRanking[],
  campanha: Campanha,
  f: FiltrosJogos,
  competicoes: Pick<Competicao, "id" | "nome">[],
): Relatorio {
  // O resultado (V/E/D) não é filtro das estatísticas.
  const filtros = { ...f, resultado: undefined };
  return {
    titulo: "Artilharia",
    subtitulo: descreverFiltros(filtros, competicoes),
    arquivo: nomeComFiltros("artilharia", filtros, competicoes),
    resumo: [
      { rotulo: "Jogos", valor: String(campanha.jogos) },
      { rotulo: "Gols marcados", valor: String(campanha.gp) },
      {
        rotulo: "Média por jogo",
        valor: campanha.jogos ? (campanha.gp / campanha.jogos).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : "-",
      },
    ],
    tabelas: [
      tabelaRanking("Artilharia", "Gols", artilheiros, "Nenhum gol com autor lançado nesses jogos."),
      tabelaRanking("Assistências", "Assist.", garcons, "Nenhuma assistência lançada nesses jogos."),
    ],
  };
}
