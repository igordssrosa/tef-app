"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BarChart3, Flame, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import type { Competicao } from "@/lib/competicoes/tipos";
import { ROTULO_TIPO_JOGO, TIPOS_JOGO, type JogoPublico } from "@/lib/jogos/tipos";
import {
  filtrar,
  jogosComResultado,
  maiorGoleada,
  montarRanking,
  resultadosPorMes,
  retrospectoPorAdversario,
  sequenciasInvictas,
  somarCampanha,
  type LinhaRanking,
  type LinhaEstatistica,
  type Retrospecto,
  type Sequencia,
} from "@/lib/estatisticas/tipos";
import { dataNumerica } from "@/lib/datas";
import { Filtro } from "@/components/form/filtro";
import { ResumoCampanha } from "@/components/jogos/resumo-campanha";
import { ListaRanking } from "@/components/estatisticas/lista-ranking";
import { GraficoResultados } from "@/components/estatisticas/grafico-resultados";

type Props = {
  linhas: LinhaEstatistica[];
  artilharia: LinhaRanking[];
  assistencias: LinhaRanking[];
  jogos: JogoPublico[];
  competicoes: Pick<Competicao, "id" | "nome" | "temporada">[];
};

/**
 * Estatísticas com filtros no endereço (/estatisticas?temporada=2026),
 * igual à lista de jogos. Usa useSearchParams: fica dentro de <Suspense>.
 */
export function PainelEstatisticas({ linhas, artilharia, assistencias, jogos, competicoes }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const f = {
    temporada: params.get("temporada") ?? "",
    tipo: params.get("tipo") ?? "",
    competicao: params.get("competicao") ?? "",
  };

  function mudarFiltro(chave: string, valor: string) {
    const novos = new URLSearchParams(params);
    if (valor) novos.set(chave, valor);
    else novos.delete(chave);
    // Amistoso não tem competição.
    if (chave === "tipo" && valor === "amistoso") novos.delete("competicao");
    const busca = novos.toString();
    router.replace(busca ? `${pathname}?${busca}` : pathname, { scroll: false });
  }

  const temporadas = useMemo(
    () => [...new Set(linhas.map((l) => l.temporada))].sort((a, b) => b - a),
    [linhas],
  );
  const competicoesDaTemporada = competicoes.filter(
    (c) => !f.temporada || String(c.temporada) === f.temporada,
  );

  const campanha = somarCampanha(filtrar(linhas, f));
  const artilheiros = montarRanking(filtrar(artilharia, f));
  const garcons = montarRanking(filtrar(assistencias, f));
  const emOrdem = jogosComResultado(filtrar(jogos, f));
  const meses = resultadosPorMes(emOrdem);
  const aplicada = maiorGoleada(emOrdem, 1);
  const sofrida = maiorGoleada(emOrdem, -1);
  const invicta = sequenciasInvictas(emOrdem);
  const retrospecto = retrospectoPorAdversario(emOrdem);
  const temFiltro = !!(f.temporada || f.tipo || f.competicao);

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Filtro rotulo="Temporada" valor={f.temporada} onChange={(v) => mudarFiltro("temporada", v)}>
          <option value="">Temporada</option>
          {temporadas.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Filtro>
        <Filtro rotulo="Tipo" valor={f.tipo} onChange={(v) => mudarFiltro("tipo", v)}>
          <option value="">Tipo</option>
          {TIPOS_JOGO.map((t) => (
            <option key={t} value={t}>
              {ROTULO_TIPO_JOGO[t]}s
            </option>
          ))}
        </Filtro>
        <Filtro
          rotulo="Competição"
          valor={f.competicao}
          onChange={(v) => mudarFiltro("competicao", v)}
          desabilitado={f.tipo === "amistoso"}
        >
          <option value="">Competição</option>
          {competicoesDaTemporada.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
              {f.temporada ? "" : ` (${c.temporada})`}
            </option>
          ))}
        </Filtro>
      </div>

      {campanha.jogos === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          <BarChart3 className="size-4 shrink-0" />
          {temFiltro
            ? "Nenhum jogo realizado com esses filtros."
            : "Nenhum jogo realizado ainda. As estatísticas aparecem depois do primeiro resultado."}
        </p>
      ) : (
        <>
          <Secao titulo="Campanha">
            <ResumoCampanha campanha={campanha} />
          </Secao>

          <Secao titulo="Resultados por mês">
            <GraficoResultados meses={meses} />
          </Secao>

          <Secao titulo="Artilharia">
            <ListaRanking itens={artilheiros} vazio="Nenhum gol com autor lançado nesses jogos." />
          </Secao>

          <Secao titulo="Assistências">
            <ListaRanking
              itens={garcons}
              tipo="assistencias"
              vazio="Nenhuma assistência lançada nesses jogos."
            />
          </Secao>

          <Secao titulo="Destaques">
            <div className="grid gap-3 sm:grid-cols-2">
              <CartaoGoleada
                titulo="Maior goleada aplicada"
                icone={<TrendingUp className="size-4 text-vitoria" />}
                jogo={aplicada}
              />
              <CartaoGoleada
                titulo="Maior goleada sofrida"
                icone={<TrendingDown className="size-4 text-derrota" />}
                jogo={sofrida}
              />
              <CartaoSequencia
                titulo="Maior sequência invicta"
                icone={<ShieldCheck className="size-4 text-primary" />}
                sequencia={invicta.maior}
              />
              <CartaoSequencia
                titulo="Invencibilidade atual"
                icone={<Flame className="size-4 text-destaque" />}
                sequencia={invicta.atual}
              />
            </div>
          </Secao>

          <Secao titulo="Retrospecto por adversário">
            <TabelaRetrospecto linhas={retrospecto} />
          </Secao>
        </>
      )}
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[15px] font-semibold tracking-tight">{titulo}</h2>
      {children}
    </section>
  );
}

function Cartao({
  titulo,
  icone,
  href,
  children,
}: {
  titulo: string;
  icone: React.ReactNode;
  href?: string;
  children: React.ReactNode;
}) {
  const conteudo = (
    <>
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icone}
        {titulo}
      </span>
      {children}
    </>
  );
  const classe = "flex flex-col gap-1.5 rounded-2xl border p-4";
  return href ? (
    <Link href={href} className={`${classe} transition-colors hover:bg-muted/40`}>
      {conteudo}
    </Link>
  ) : (
    <div className={classe}>{conteudo}</div>
  );
}

function CartaoGoleada({
  titulo,
  icone,
  jogo,
}: {
  titulo: string;
  icone: React.ReactNode;
  jogo: JogoPublico | null;
}) {
  if (!jogo) {
    return (
      <Cartao titulo={titulo} icone={icone}>
        <span className="text-sm text-muted-foreground">Nenhuma ainda.</span>
      </Cartao>
    );
  }
  return (
    <Cartao titulo={titulo} icone={icone} href={`/jogos/${jogo.id}`}>
      <span className="flex items-baseline gap-2">
        <span className="font-numero text-3xl">
          {jogo.gols_pro}–{jogo.gols_contra}
        </span>
        <span className="truncate text-sm font-medium">{jogo.adversario_nome}</span>
      </span>
      <span className="text-xs text-muted-foreground">{dataNumerica(jogo.data)}</span>
    </Cartao>
  );
}

function CartaoSequencia({
  titulo,
  icone,
  sequencia,
}: {
  titulo: string;
  icone: React.ReactNode;
  sequencia: Sequencia;
}) {
  const { jogos, primeiro, ultimo } = sequencia;
  return (
    <Cartao titulo={titulo} icone={icone}>
      <span className="text-lg font-medium tracking-tight">
        {jogos === 0
          ? "Perdeu o último jogo"
          : `${jogos} ${jogos === 1 ? "jogo" : "jogos"} sem perder`}
      </span>
      {primeiro && ultimo && (
        <span className="text-xs text-muted-foreground">
          {primeiro === ultimo
            ? dataNumerica(primeiro.data)
            : `${dataNumerica(primeiro.data)} a ${dataNumerica(ultimo.data)}`}
        </span>
      )}
    </Cartao>
  );
}

function TabelaRetrospecto({ linhas }: { linhas: Retrospecto[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th className="p-2 pl-0 text-left font-medium">Adversário</th>
            <th className="p-2 font-medium" title="Jogos">J</th>
            <th className="p-2 font-medium" title="Vitórias">V</th>
            <th className="p-2 font-medium" title="Empates">E</th>
            <th className="p-2 font-medium" title="Derrotas">D</th>
            <th className="p-2 font-medium" title="Gols pró">GP</th>
            <th className="p-2 pr-0 font-medium" title="Gols contra">GC</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {linhas.map((r) => (
            <tr key={r.adversario_id} className="text-center tabular-nums">
              <td className="max-w-40 truncate p-2 pl-0 text-left font-medium">{r.adversario_nome}</td>
              <td className="p-2">{r.jogos}</td>
              <td className="p-2 text-vitoria">{r.v}</td>
              <td className="p-2 text-muted-foreground">{r.e}</td>
              <td className="p-2 text-derrota">{r.d}</td>
              <td className="p-2">{r.gp}</td>
              <td className="p-2 pr-0">{r.gc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
