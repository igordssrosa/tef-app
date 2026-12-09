import { ROTULO_SITUACAO, type Situacao } from "@/lib/financeiro/tipos";
import { cn } from "@/lib/utils";

const CORES: Record<Situacao, string> = {
  pago: "bg-sucesso/15 text-sucesso",
  pendente: "bg-aviso/15 text-aviso",
  atrasado: "bg-destructive/15 text-destructive",
  isento: "bg-muted text-muted-foreground",
};

/** Etiqueta colorida: Pago / Pendente / Atrasado / Isento. */
export function BadgeSituacao({
  situacao,
  className,
}: {
  situacao: Situacao;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold",
        CORES[situacao],
        className,
      )}
    >
      {ROTULO_SITUACAO[situacao]}
    </span>
  );
}
