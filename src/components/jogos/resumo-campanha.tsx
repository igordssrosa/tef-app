import type { Campanha } from "@/lib/jogos/tipos";
import { cn } from "@/lib/utils";

/**
 * Campanha em forma de placar: jogos e V/E/D em números grandes, uma
 * barra com a proporção de vitórias, empates e derrotas, e os gols,
 * o saldo e o aproveitamento embaixo.
 */
export function ResumoCampanha({ campanha }: { campanha: Campanha }) {
  const principais = [
    { rotulo: "Jogos", valor: campanha.jogos },
    { rotulo: "Vitórias", valor: campanha.v, cor: "text-vitoria" },
    { rotulo: "Empates", valor: campanha.e, cor: "text-empate" },
    { rotulo: "Derrotas", valor: campanha.d, cor: "text-derrota" },
  ];
  const secundarios = [
    { rotulo: "Gols pró", valor: campanha.gp },
    { rotulo: "Gols contra", valor: campanha.gc },
    { rotulo: "Saldo", valor: campanha.saldo > 0 ? `+${campanha.saldo}` : campanha.saldo },
    {
      rotulo: "Aproveitamento",
      valor:
        campanha.aproveitamento === null ? "–" : `${campanha.aproveitamento.toLocaleString("pt-BR")}%`,
    },
  ];
  const fatias = [
    { valor: campanha.v, cor: "bg-vitoria" },
    { valor: campanha.e, cor: "bg-empate" },
    { valor: campanha.d, cor: "bg-derrota" },
  ].filter((f) => f.valor > 0);

  return (
    <div className="rounded-2xl border bg-card p-4">
      <dl className="grid grid-cols-4 divide-x">
        {principais.map((i) => (
          <div key={i.rotulo} className="flex flex-col-reverse items-center gap-1">
            <dt className="text-xs text-muted-foreground">{i.rotulo}</dt>
            <dd className={cn("font-placar text-5xl", i.cor)}>{i.valor}</dd>
          </div>
        ))}
      </dl>

      {/* Proporção V/E/D (só decoração: os números estão logo acima). */}
      {campanha.jogos > 0 && (
        <div aria-hidden className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full">
          {fatias.map((f, i) => (
            <span key={i} className={f.cor} style={{ flexGrow: f.valor }} />
          ))}
        </div>
      )}

      <dl className="mt-4 grid grid-cols-4 gap-2 border-t pt-3">
        {secundarios.map((i) => (
          <div key={i.rotulo} className="flex flex-col-reverse items-center gap-0.5 text-center">
            <dt className="text-[11px] leading-tight text-muted-foreground">{i.rotulo}</dt>
            <dd className="font-placar text-2xl">{i.valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
