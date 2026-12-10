import { ROTULO_STATUS_COMPETICAO, type StatusCompeticao } from "@/lib/competicoes/tipos";
import { cn } from "@/lib/utils";

const PONTO: Record<StatusCompeticao, string> = {
  em_andamento: "bg-primary",
  proxima: "bg-aviso",
  finalizada: "bg-empate",
};

/** Status da competição: um ponto colorido e o texto, sem caixa. */
export function BadgeStatusCompeticao({ status }: { status: StatusCompeticao }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("size-1.5 rounded-full", PONTO[status])} />
      {ROTULO_STATUS_COMPETICAO[status]}
    </span>
  );
}
