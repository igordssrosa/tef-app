import { formatarReais, type TotaisMes } from "@/lib/financeiro/tipos";
import { cn } from "@/lib/utils";

/** Três números do mês: arrecadado, em aberto e quantos pagaram. */
export function ResumoMes({ totais, className }: { totais: TotaisMes; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-3 gap-2", className)}>
      <Numero rotulo="Arrecadado" valor={formatarReais(totais.arrecadado)} cor="text-sucesso" />
      <Numero
        rotulo={totais.atrasados > 0 ? `Em aberto (${totais.atrasados} atrasado${totais.atrasados === 1 ? "" : "s"})` : "Em aberto"}
        valor={formatarReais(totais.emAberto)}
        cor={totais.emAberto > 0 ? "text-destructive" : undefined}
      />
      <Numero rotulo="Pagaram" valor={`${totais.pagos} de ${totais.cobrados}`} />
    </dl>
  );
}

function Numero({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border bg-card p-3">
      <dt className="text-xs leading-tight text-muted-foreground">{rotulo}</dt>
      <dd className={cn("text-lg font-bold tabular-nums sm:text-xl", cor)}>{valor}</dd>
    </div>
  );
}
