import type { Campanha } from "@/lib/jogos/tipos";
import { cn } from "@/lib/utils";

/**
 * Campanha: jogos e V/E/D em números grandes de traço fino, uma linha
 * fina com a proporção de vitórias, empates e derrotas, e os gols, o
 * saldo e o aproveitamento embaixo. Sem caixa em volta.
 */
export function ResumoCampanha({ campanha }: { campanha: Campanha }) {
  const principais = [
    { rotulo: "Jogos", valor: campanha.jogos, ponto: undefined },
    { rotulo: "Vitórias", valor: campanha.v, ponto: "bg-vitoria" },
    { rotulo: "Empates", valor: campanha.e, ponto: "bg-empate" },
    { rotulo: "Derrotas", valor: campanha.d, ponto: "bg-derrota" },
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
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-4">
        {principais.map((i) => (
          <div key={i.rotulo} className="flex flex-col-reverse gap-1.5">
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {i.ponto && <span className={cn("size-1.5 rounded-full", i.ponto)} />}
              {i.rotulo}
            </dt>
            <dd className="font-numero text-5xl md:text-6xl">{i.valor}</dd>
          </div>
        ))}
      </dl>

      {/* Proporção V/E/D (só decoração: os números estão logo acima). */}
      {campanha.jogos > 0 && (
        <div aria-hidden className="flex h-1 gap-1 overflow-hidden">
          {fatias.map((f, i) => (
            <span key={i} className={cn("rounded-full", f.cor)} style={{ flexGrow: f.valor }} />
          ))}
        </div>
      )}

      <dl className="grid grid-cols-4 gap-2 border-t pt-4">
        {secundarios.map((i) => (
          <div key={i.rotulo} className="flex flex-col-reverse gap-1">
            <dt className="text-[11px] leading-tight text-muted-foreground">{i.rotulo}</dt>
            <dd className="text-lg font-medium tabular-nums tracking-tight">{i.valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
