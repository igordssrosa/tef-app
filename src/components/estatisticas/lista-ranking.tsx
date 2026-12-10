import Link from "next/link";
import { Footprints, Goal } from "lucide-react";
import type { ItemRanking } from "@/lib/estatisticas/tipos";
import { nomeExibicao } from "@/lib/membros/tipos";
import { FotoMembro } from "@/components/membros/foto-membro";
import { cn } from "@/lib/utils";

/** O que o ranking conta: muda o ícone e a palavra embaixo do número. */
export type TipoRanking = "gols" | "assistencias";

const UNIDADE: Record<TipoRanking, [singular: string, plural: string]> = {
  gols: ["gol", "gols"],
  assistencias: ["assist.", "assist."],
};

const VAZIO: Record<TipoRanking, string> = {
  gols: "Nenhum gol lançado ainda.",
  assistencias: "Nenhuma assistência lançada ainda.",
};

/**
 * Ranking (artilharia ou assistências), com foto e link para o perfil.
 * `limite` corta a lista (ex.: top 5 no Início).
 */
export function ListaRanking({
  itens,
  tipo = "gols",
  limite,
  vazio,
}: {
  itens: ItemRanking[];
  tipo?: TipoRanking;
  limite?: number;
  vazio?: string;
}) {
  const Icone = tipo === "gols" ? Goal : Footprints;

  if (itens.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
        <Icone className="size-4 shrink-0" />
        {vazio ?? VAZIO[tipo]}
      </p>
    );
  }

  const lista = limite ? itens.slice(0, limite) : itens;
  const maximo = itens[0].total;
  const [singular, plural] = UNIDADE[tipo];

  return (
    <ol className="flex flex-col divide-y rounded-2xl border bg-card">
      {lista.map((a) => {
        const nome = nomeExibicao(a);
        const lider = a.posicao === 1;
        return (
          <li key={a.membro_id}>
            <Link
              href={`/elenco/${a.membro_id}`}
              className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/50"
            >
              <span
                className={cn(
                  "font-placar w-7 shrink-0 text-center text-2xl text-muted-foreground",
                  lider && "text-ouro",
                )}
              >
                {a.posicao}º
              </span>
              <FotoMembro
                url={a.foto_url}
                nome={a.nome}
                sizes="40px"
                className={cn("size-10 shrink-0 rounded-full", lider && "ring-2 ring-ouro ring-offset-2 ring-offset-card")}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-semibold">
                  {nome}
                  {!a.ativo && (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">(inativo)</span>
                  )}
                </span>
                {/* Barrinha proporcional ao total do líder. */}
                <span aria-hidden className="h-1.5 w-full rounded-full bg-muted">
                  <span
                    className={cn("block h-full rounded-full", lider ? "bg-ouro" : "bg-primary")}
                    style={{ width: `${(a.total / maximo) * 100}%` }}
                  />
                </span>
              </div>
              <span className="flex shrink-0 flex-col items-end leading-tight">
                <span className="font-placar text-3xl">{a.total}</span>
                <span className="text-[11px] text-muted-foreground">{a.total === 1 ? singular : plural}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
