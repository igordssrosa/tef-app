import type { Campanha } from "@/lib/jogos/tipos";
import { cn } from "@/lib/utils";

/** Cartões V / E / D / GP / GC / saldo / aproveitamento. */
export function ResumoCampanha({ campanha }: { campanha: Campanha }) {
  const itens: { rotulo: string; valor: string | number; cor?: string }[] = [
    { rotulo: "Jogos", valor: campanha.jogos },
    { rotulo: "Vitórias", valor: campanha.v, cor: "text-green-700" },
    { rotulo: "Empates", valor: campanha.e, cor: "text-zinc-500" },
    { rotulo: "Derrotas", valor: campanha.d, cor: "text-red-700" },
    { rotulo: "Gols pró", valor: campanha.gp },
    { rotulo: "Gols contra", valor: campanha.gc },
    {
      rotulo: "Saldo",
      valor: campanha.saldo > 0 ? `+${campanha.saldo}` : campanha.saldo,
    },
    {
      rotulo: "Aproveit.",
      valor:
        campanha.aproveitamento === null
          ? "–"
          : `${campanha.aproveitamento.toLocaleString("pt-BR")}%`,
    },
  ];

  return (
    <dl className="grid grid-cols-4 gap-2">
      {itens.map((i) => (
        <div
          key={i.rotulo}
          className="flex flex-col-reverse items-center rounded-xl border bg-card px-1 py-2"
        >
          <dt className="text-[11px] text-muted-foreground">{i.rotulo}</dt>
          <dd className={cn("text-xl font-bold tabular-nums", i.cor)}>{i.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
