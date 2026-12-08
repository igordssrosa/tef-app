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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Competições</h1>
        <SoDiretoria>
          <Button nativeButton={false} render={<Link href="/competicoes/novo" />}>
            <Plus />
            Nova
          </Button>
        </SoDiretoria>
      </div>

      {competicoes.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          <Trophy className="size-4 shrink-0" />
          Nenhuma competição cadastrada ainda.
        </p>
      ) : (
        [...porTemporada].map(([temporada, lista]) => (
          <section key={temporada} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-muted-foreground">{temporada}</h2>
            <ul className="flex flex-col gap-2">
              {lista.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/competicoes/${c.id}`}
                    className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-muted/50"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Trophy className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-semibold">{c.nome}</span>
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
                          <Medal className="size-3.5 text-amber-500" />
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
