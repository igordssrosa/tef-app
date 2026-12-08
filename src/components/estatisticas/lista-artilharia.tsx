import Link from "next/link";
import { Goal } from "lucide-react";
import type { Artilheiro } from "@/lib/estatisticas/tipos";
import { nomeExibicao } from "@/lib/membros/tipos";
import { FotoMembro } from "@/components/membros/foto-membro";
import { cn } from "@/lib/utils";

/**
 * Ranking de artilheiros, com foto e link para o perfil.
 * `limite` corta a lista (ex.: top 5 no Início).
 */
export function ListaArtilharia({
  artilheiros,
  limite,
  vazio = "Nenhum gol lançado ainda.",
}: {
  artilheiros: Artilheiro[];
  limite?: number;
  vazio?: string;
}) {
  if (artilheiros.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
        <Goal className="size-4 shrink-0" />
        {vazio}
      </p>
    );
  }

  const lista = limite ? artilheiros.slice(0, limite) : artilheiros;
  const maximo = artilheiros[0].gols;

  return (
    <ol className="flex flex-col divide-y rounded-xl border bg-card">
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
                  "w-6 shrink-0 text-center text-sm font-bold tabular-nums text-muted-foreground",
                  lider && "text-primary",
                )}
              >
                {a.posicao}º
              </span>
              <FotoMembro
                url={a.foto_url}
                nome={a.nome}
                sizes="40px"
                className={cn("size-10 shrink-0 rounded-full", lider && "ring-2 ring-primary")}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-semibold">
                  {nome}
                  {!a.ativo && (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">(inativo)</span>
                  )}
                </span>
                {/* Barrinha proporcional aos gols do líder. */}
                <span aria-hidden className="h-1.5 w-full rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${(a.gols / maximo) * 100}%` }}
                  />
                </span>
              </div>
              <span className="flex shrink-0 flex-col items-end leading-tight">
                <span className="text-xl font-bold tabular-nums">{a.gols}</span>
                <span className="text-[11px] text-muted-foreground">{a.gols === 1 ? "gol" : "gols"}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
