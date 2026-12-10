import { classeSelect } from "@/components/form/campos";
import { cn } from "@/lib/utils";

/** Caixa de seleção dos filtros, em pílula (fica escura quando tem valor escolhido). */
export function Filtro({
  rotulo,
  valor,
  onChange,
  desabilitado,
  children,
}: {
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  desabilitado?: boolean;
  children: React.ReactNode;
}) {
  return (
    <select
      aria-label={rotulo}
      value={valor}
      disabled={desabilitado}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        classeSelect,
        "h-10 rounded-full border-border bg-card px-3.5 transition-colors",
        valor && "border-foreground bg-foreground font-medium text-background",
      )}
    >
      {children}
    </select>
  );
}
