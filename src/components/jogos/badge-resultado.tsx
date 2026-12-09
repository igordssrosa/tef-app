import { ROTULO_RESULTADO, type Resultado } from "@/lib/jogos/tipos";
import { cn } from "@/lib/utils";

const CORES: Record<Resultado, string> = {
  V: "bg-vitoria text-vitoria-foreground",
  E: "bg-empate text-empate-foreground",
  D: "bg-derrota text-derrota-foreground",
};

/** Quadradinho colorido V / E / D. */
export function BadgeResultado({
  resultado,
  className,
}: {
  resultado: Resultado;
  className?: string;
}) {
  return (
    <span
      title={ROTULO_RESULTADO[resultado]}
      className={cn(
        "inline-grid size-7 shrink-0 place-items-center rounded-md text-sm font-bold",
        CORES[resultado],
        className,
      )}
    >
      {resultado}
      <span className="sr-only"> ({ROTULO_RESULTADO[resultado]})</span>
    </span>
  );
}
