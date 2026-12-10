import { ROTULO_RESULTADO, type Resultado } from "@/lib/jogos/tipos";
import { cn } from "@/lib/utils";

const CORES: Record<Resultado, string> = {
  V: "bg-vitoria/12 text-vitoria",
  E: "bg-muted text-muted-foreground",
  D: "bg-derrota/12 text-derrota",
};

/** Letra V / E / D num círculo com a cor do resultado, em tom suave. */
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
        "inline-grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
        CORES[resultado],
        className,
      )}
    >
      {resultado}
      <span className="sr-only"> ({ROTULO_RESULTADO[resultado]})</span>
    </span>
  );
}
