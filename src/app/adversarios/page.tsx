import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus, Shield } from "lucide-react";
import { listarAdversarios, listarJogosPublicos } from "@/lib/jogos/dados";
import type { Resultado } from "@/lib/jogos/tipos";
import { EscudoTime } from "@/components/escudo";
import { SoDiretoria } from "@/components/so-diretoria";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Adversários",
  description: "Times que já enfrentaram o TEF Futebol Clube e o retrospecto contra cada um.",
};

type Retrospecto = Record<Resultado, number> & { jogos: number };

/** Adversários com escudo e o retrospecto do TEF contra cada um. */
export default async function PaginaAdversarios() {
  const [adversarios, jogos] = await Promise.all([listarAdversarios(), listarJogosPublicos()]);

  // Só jogos com resultado (realizado ou W.O.) entram na conta.
  const retrospecto = new Map<string, Retrospecto>();
  for (const j of jogos) {
    if (!j.resultado) continue;
    const r = retrospecto.get(j.adversario_id) ?? { jogos: 0, V: 0, E: 0, D: 0 };
    r.jogos += 1;
    r[j.resultado] += 1;
    retrospecto.set(j.adversario_id, r);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-8">
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h1 className="titulo-pagina">Adversários</h1>
          <p className="text-sm text-muted-foreground">
            {adversarios.length === 1 ? "1 time" : `${adversarios.length} times`}
          </p>
        </div>
        <SoDiretoria>
          <Button nativeButton={false} render={<Link href="/adversarios/novo" />}>
            <Plus />
            Novo
          </Button>
        </SoDiretoria>
      </div>

      {adversarios.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          <Shield className="size-4 shrink-0" />
          Nenhum adversário cadastrado ainda.
        </p>
      ) : (
        <ul className="flex flex-col divide-y border-y">
          {adversarios.map((a) => {
            const r = retrospecto.get(a.id);
            return (
              <li key={a.id} className="flex items-center gap-4 py-3">
                <EscudoTime url={a.escudo_url} nome={a.nome} className="size-11 text-xs" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{a.nome}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {[a.cidade, r ? `${r.jogos} ${r.jogos === 1 ? "jogo" : "jogos"}` : "Sem jogos"]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </div>
                {r && (
                  <span
                    className="flex shrink-0 gap-2.5 text-sm tabular-nums"
                    aria-label={`${r.V} vitórias, ${r.E} empates, ${r.D} derrotas`}
                  >
                    <span className="text-vitoria">{r.V}V</span>
                    <span className="text-muted-foreground">{r.E}E</span>
                    <span className="text-derrota">{r.D}D</span>
                  </span>
                )}
                <SoDiretoria>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 shrink-0 text-muted-foreground"
                    nativeButton={false}
                    render={<Link href={`/adversarios/${a.id}/editar`} aria-label={`Editar ${a.nome}`} />}
                  >
                    <Pencil />
                  </Button>
                </SoDiretoria>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
