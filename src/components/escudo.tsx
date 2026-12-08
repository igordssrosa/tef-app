import { cn } from "cn";

/**
 * Escudo provisório do TEF (círculo com a sigla).
 * Na Fase 7 será trocado pelo escudo enviado em Configurações.
 */
export function Escudo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-black tracking-tight text-primary-foreground ring-2 ring-white/80",
        className,
      )}
    >
      TEF
    </span>
  );
}
