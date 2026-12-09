import {
  calcularAproveitamento,
  type Campanha,
  type JogoPublico,
  type Resultado,
  type TipoJogo,
} from "@/lib/jogos/tipos";

/**
 * Tipos e contas das estatísticas. Funções puras (sem banco): rodam no
 * servidor e no navegador, depois de filtrar por temporada/tipo/competição.
 */

/** Uma linha da view vw_estatisticas_time. */
export type LinhaEstatistica = {
  temporada: number;
  tipo: TipoJogo;
  competicao_id: string | null;
  competicao_nome: string | null;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  gols_pro: number;
  gols_contra: number;
  saldo: number;
};

export const COLUNAS_ESTATISTICA =
  "temporada, tipo, competicao_id, competicao_nome, jogos, vitorias, empates, derrotas, gols_pro, gols_contra, saldo";

/**
 * Uma linha das views vw_artilharia e vw_assistencias. A coluna de
 * contagem (gols ou assistencias) chega com o nome "total" (apelido na
 * consulta), então as duas usam o mesmo ranking.
 */
export type LinhaRanking = {
  membro_id: string;
  nome: string;
  apelido: string | null;
  foto_url: string | null;
  ativo: boolean;
  temporada: number;
  tipo: TipoJogo;
  competicao_id: string | null;
  total: number;
};

const COLUNAS_RANKING = "membro_id, nome, apelido, foto_url, ativo, temporada, tipo, competicao_id";
export const COLUNAS_ARTILHARIA = `${COLUNAS_RANKING}, total:gols`;
export const COLUNAS_ASSISTENCIAS = `${COLUNAS_RANKING}, total:assistencias`;

/** Filtros da tela (vazio = todos). */
export type Filtros = { temporada?: string; tipo?: string; competicao?: string };

type Filtravel = { temporada: number; tipo: TipoJogo; competicao_id: string | null };

/** Aplica os filtros a qualquer lista que tenha temporada/tipo/competição. */
export function filtrar<T extends Filtravel>(itens: T[], f: Filtros): T[] {
  return itens.filter(
    (i) =>
      (!f.temporada || String(i.temporada) === f.temporada) &&
      (!f.tipo || i.tipo === f.tipo) &&
      (!f.competicao || i.competicao_id === f.competicao),
  );
}

/** Soma as linhas da view e calcula o aproveitamento no fim. */
export function somarCampanha(linhas: LinhaEstatistica[]): Campanha {
  const c = { jogos: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  for (const l of linhas) {
    c.jogos += l.jogos;
    c.v += l.vitorias;
    c.e += l.empates;
    c.d += l.derrotas;
    c.gp += l.gols_pro;
    c.gc += l.gols_contra;
  }
  return { ...c, saldo: c.gp - c.gc, aproveitamento: calcularAproveitamento(c.v, c.e, c.jogos) };
}

// ---------------------------------------------------------------------
// Rankings (artilharia e assistências)
// ---------------------------------------------------------------------

export type ItemRanking = {
  membro_id: string;
  nome: string;
  apelido: string | null;
  foto_url: string | null;
  ativo: boolean;
  /** Gols (artilharia) ou assistências. */
  total: number;
  /** Posição no ranking (empatados dividem a mesma posição). */
  posicao: number;
};

/** Soma o total de cada jogador e ordena (maior primeiro). */
export function montarRanking(linhas: LinhaRanking[]): ItemRanking[] {
  const porMembro = new Map<string, Omit<ItemRanking, "posicao">>();
  for (const l of linhas) {
    const atual = porMembro.get(l.membro_id);
    if (atual) atual.total += l.total;
    else {
      const { membro_id, nome, apelido, foto_url, ativo, total } = l;
      porMembro.set(membro_id, { membro_id, nome, apelido, foto_url, ativo, total });
    }
  }
  const ordenados = [...porMembro.values()].sort(
    (a, b) => b.total - a.total || (a.apelido || a.nome).localeCompare(b.apelido || b.nome, "pt-BR"),
  );
  // Ranking "1, 2, 2, 4": quem empata fica na mesma posição.
  const ranking: ItemRanking[] = [];
  ordenados.forEach((a, i) => {
    const anterior = ranking[i - 1];
    const posicao = anterior && anterior.total === a.total ? anterior.posicao : i + 1;
    ranking.push({ ...a, posicao });
  });
  return ranking;
}

// ---------------------------------------------------------------------
// Contas feitas a partir da lista de jogos
// ---------------------------------------------------------------------

/** Só jogos com resultado (realizado ou W.O.), do mais antigo ao mais novo. */
export function jogosComResultado(jogos: JogoPublico[]) {
  return jogos
    .filter((j): j is JogoPublico & { resultado: Resultado } => j.resultado !== null)
    .sort(
      (a, b) =>
        a.data.localeCompare(b.data) || (a.horario ?? "").localeCompare(b.horario ?? ""),
    );
}

export type Mes = { chave: string; rotulo: string; V: number; E: number; D: number };

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Resultados por mês (só meses com jogo). Recebe a lista já em ordem
 * cronológica. Com várias temporadas, o rótulo leva o ano ("mar/26").
 */
export function resultadosPorMes(emOrdem: { data: string; resultado: Resultado }[]): Mes[] {
  const anos = new Set(emOrdem.map((j) => j.data.slice(0, 4)));
  const meses = new Map<string, Mes>();
  for (const j of emOrdem) {
    const chave = j.data.slice(0, 7); // "2026-03"
    let m = meses.get(chave);
    if (!m) {
      const nome = MESES[Number(chave.slice(5, 7)) - 1];
      m = { chave, rotulo: anos.size > 1 ? `${nome}/${chave.slice(2, 4)}` : nome, V: 0, E: 0, D: 0 };
      meses.set(chave, m);
    }
    m[j.resultado]++;
  }
  return [...meses.values()];
}

/**
 * Maior goleada aplicada (sinal = 1) ou sofrida (sinal = -1): maior
 * diferença de gols num jogo realizado. Empate na diferença: mais gols
 * marcados (aplicada) / sofridos (sofrida); depois, o mais recente.
 */
export function maiorGoleada(emOrdem: JogoPublico[], sinal: 1 | -1): JogoPublico | null {
  let melhor: JogoPublico | null = null;
  let melhorDif = 0;
  for (const j of emOrdem) {
    if (j.status !== "realizado" || j.gols_pro === null || j.gols_contra === null) continue;
    const dif = (j.gols_pro - j.gols_contra) * sinal;
    if (dif <= 0) continue;
    const gols = sinal === 1 ? j.gols_pro : j.gols_contra;
    const golsMelhor = melhor ? (sinal === 1 ? melhor.gols_pro! : melhor.gols_contra!) : -1;
    // ">=" no desempate final: como a lista é cronológica, fica o mais recente.
    if (dif > melhorDif || (dif === melhorDif && gols >= golsMelhor)) {
      melhor = j;
      melhorDif = dif;
    }
  }
  return melhor;
}

export type Sequencia = {
  jogos: number;
  primeiro: JogoPublico | null;
  ultimo: JogoPublico | null;
};

/**
 * Sequências invictas (jogos seguidos sem derrota). Devolve a maior de
 * todas e a atual (a que está valendo agora, contando do último jogo).
 */
export function sequenciasInvictas(emOrdem: (JogoPublico & { resultado: Resultado })[]) {
  let maior: Sequencia = { jogos: 0, primeiro: null, ultimo: null };
  let atual: Sequencia = { jogos: 0, primeiro: null, ultimo: null };
  for (const j of emOrdem) {
    if (j.resultado === "D") {
      atual = { jogos: 0, primeiro: null, ultimo: null };
      continue;
    }
    atual = { jogos: atual.jogos + 1, primeiro: atual.primeiro ?? j, ultimo: j };
    if (atual.jogos >= maior.jogos) maior = atual; // ">=": a mais recente vence o empate
  }
  return { maior, atual };
}

export type Retrospecto = {
  adversario_id: string;
  adversario_nome: string;
  jogos: number;
  v: number;
  e: number;
  d: number;
  gp: number;
  gc: number;
};

/** Retrospecto contra cada adversário (mais jogos primeiro). */
export function retrospectoPorAdversario(
  emOrdem: (JogoPublico & { resultado: Resultado })[],
): Retrospecto[] {
  const porAdversario = new Map<string, Retrospecto>();
  for (const j of emOrdem) {
    let r = porAdversario.get(j.adversario_id);
    if (!r) {
      r = {
        adversario_id: j.adversario_id,
        adversario_nome: j.adversario_nome,
        jogos: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0,
      };
      porAdversario.set(j.adversario_id, r);
    }
    r.jogos++;
    if (j.resultado === "V") r.v++;
    else if (j.resultado === "E") r.e++;
    else r.d++;
    r.gp += j.gols_pro ?? 0; // W.O. não tem placar: não soma gols
    r.gc += j.gols_contra ?? 0;
  }
  return [...porAdversario.values()].sort(
    (a, b) => b.jogos - a.jogos || a.adversario_nome.localeCompare(b.adversario_nome, "pt-BR"),
  );
}
