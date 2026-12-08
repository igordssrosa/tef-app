"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarX } from "lucide-react";
import type { Competicao } from "@/lib/competicoes/tipos";
import {
  ROTULO_RESULTADO,
  ROTULO_TIPO_JOGO,
  TIPOS_JOGO,
  type JogoPublico,
  type Resultado,
} from "@/lib/jogos/tipos";
import { CartaoJogo } from "@/components/jogos/cartao-jogo";
import { classeSelect } from "@/components/form/campos";
import { cn } from "@/lib/utils";

type Props = {
  jogos: JogoPublico[];
  competicoes: Pick<Competicao, "id" | "nome" | "temporada">[];
};

const RESULTADOS: Resultado[] = ["V", "E", "D"];

/**
 * Lista de jogos com filtros. Os filtros ficam no endereço
 * (/jogos?temporada=2026&tipo=oficial), então dá para mandar o link
 * já filtrado no WhatsApp. Usa useSearchParams: fica dentro de <Suspense>.
 */
export function ListaJogos({ jogos, competicoes }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const temporada = params.get("temporada") ?? "";
  const tipo = params.get("tipo") ?? "";
  const competicao = params.get("competicao") ?? "";
  const resultado = params.get("resultado") ?? "";

  function filtrar(chave: string, valor: string) {
    const novos = new URLSearchParams(params);
    if (valor) novos.set(chave, valor);
    else novos.delete(chave);
    // Amistoso não tem competição.
    if (chave === "tipo" && valor === "amistoso") novos.delete("competicao");
    const busca = novos.toString();
    router.replace(busca ? `${pathname}?${busca}` : pathname, { scroll: false });
  }

  const temporadas = useMemo(
    () => [...new Set(jogos.map((j) => j.temporada))].sort((a, b) => b - a),
    [jogos],
  );
  const competicoesDaTemporada = competicoes.filter(
    (c) => !temporada || String(c.temporada) === temporada,
  );

  const filtrados = jogos.filter(
    (j) =>
      (!temporada || String(j.temporada) === temporada) &&
      (!tipo || j.tipo === tipo) &&
      (!competicao || j.competicao_id === competicao) &&
      (!resultado || j.resultado === resultado),
  );
  // Próximos: do mais perto para o mais longe. Resultados: mais recente primeiro.
  const proximos = filtrados.filter((j) => j.status === "agendado").reverse();
  const anteriores = filtrados.filter((j) => j.status !== "agendado");
  const temFiltro = !!(temporada || tipo || competicao || resultado);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Filtro rotulo="Temporada" valor={temporada} onChange={(v) => filtrar("temporada", v)}>
          <option value="">Todas as temporadas</option>
          {temporadas.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Filtro>
        <Filtro rotulo="Tipo" valor={tipo} onChange={(v) => filtrar("tipo", v)}>
          <option value="">Todos os tipos</option>
          {TIPOS_JOGO.map((t) => (
            <option key={t} value={t}>
              {ROTULO_TIPO_JOGO[t]}s
            </option>
          ))}
        </Filtro>
        <Filtro
          rotulo="Competição"
          valor={competicao}
          onChange={(v) => filtrar("competicao", v)}
          desabilitado={tipo === "amistoso"}
        >
          <option value="">Todas as competições</option>
          {competicoesDaTemporada.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
              {temporada ? "" : ` (${c.temporada})`}
            </option>
          ))}
        </Filtro>
        <Filtro rotulo="Resultado" valor={resultado} onChange={(v) => filtrar("resultado", v)}>
          <option value="">Todos os resultados</option>
          {RESULTADOS.map((r) => (
            <option key={r} value={r}>
              {ROTULO_RESULTADO[r]}s
            </option>
          ))}
        </Filtro>
      </div>

      {filtrados.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          <CalendarX className="size-4 shrink-0" />
          {temFiltro ? "Nenhum jogo com esses filtros." : "Nenhum jogo cadastrado ainda."}
        </p>
      ) : (
        <>
          {/* Filtrando por resultado, só sobram jogos que já aconteceram. */}
          {proximos.length > 0 && <Grupo titulo="Próximos jogos" jogos={proximos} />}
          {anteriores.length > 0 && <Grupo titulo="Resultados" jogos={anteriores} />}
        </>
      )}
    </div>
  );
}

function Grupo({ titulo, jogos }: { titulo: string; jogos: JogoPublico[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-muted-foreground">
        {titulo} <span className="font-normal">({jogos.length})</span>
      </h2>
      <ul className="flex flex-col gap-2">
        {jogos.map((j) => (
          <li key={j.id}>
            <CartaoJogo jogo={j} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Filtro({
  rotulo,
  valor,
  onChange,
  desabilitado,
  children,
}: {
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  desabilitado?: boolean;
  children: React.ReactNode;
}) {
  return (
    <select
      aria-label={rotulo}
      value={valor}
      disabled={desabilitado}
      onChange={(e) => onChange(e.target.value)}
      className={cn(classeSelect, "h-10", valor && "border-primary font-medium")}
    >
      {children}
    </select>
  );
}
