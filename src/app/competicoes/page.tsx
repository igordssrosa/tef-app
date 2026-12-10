import type { Metadata } from "next";
import Link from "next/link";
import { Medal, Plus, Trophy } from "lucide-react";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import { ROTULO_TIPO_COMPETICAO, type Competicao } from "@/lib/competicoes/tipos";
import { BadgeStatusCompeticao } from "@/components/competicoes/badge-status";
import { SoDiretoria } from "@/components/so-diretoria";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Competições",
  description: "Campeonatos, copas e torneios disputados pelo TEF Futebol Clube.",
};

export default async function PaginaCompeticoes() {
  const competicoes = await listarCompeticoes(); // do cache

  // Agrupa por temporada (já vem da mais recente para a mais antiga).
  const porTemporada = new Map<number, Competicao[]>();
  for (const c of competicoes) {
    porTemporada.set(c.temporada, [...(porTemporada.get(c.temporada) ?? []), c]);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-4 md:p-8">
      <div className="flex items-end justify-between gap-2">
        <h1 className="titulo-pagina">Competições</h1>
        <SoDiretoria>
          <Button nativeButton={false} render={<Link href="/competicoes/novo" />}>
            <Plus />
            Nova
          </Button>
        </SoDiretoria>
      </div>

      {competicoes.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          <Trophy className="size-4 shrink-0" />
          Nenhuma competição cadastrada ainda.
        </p>
      ) : (
        [...porTemporada].map(([temporada, lista]) => (
          <section key={temporada} className="flex flex-col gap-1">
            <h2 className="font-numero text-3xl text-muted-foreground">{temporada}</h2>
            <ul className="flex flex-col divide-y">
              {lista.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/competicoes/${c.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-muted/60"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border text-muted-foreground">
                      <Trophy className="size-4" strokeWidth={1.75} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-medium">{c.nome}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {[c.tipo && ROTULO_TIPO_COMPETICAO[c.tipo], c.organizador]
                          .filter(Boolean)
                          .join(" · ") || "Competição"}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <BadgeStatusCompeticao status={c.status} />
                      {c.colocacao_final && (
                        <span className="flex items-center gap-1 text-xs font-medium">
                          <Medal className="size-3.5 text-destaque" />
                          {c.colocacao_final}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
