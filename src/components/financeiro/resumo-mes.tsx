import { formatarReais, type TotaisMes } from "@/lib/financeiro/tipos";
import { cn } from "@/lib/utils";

/** Três números do mês: arrecadado, em aberto e quantos pagaram. */
export function ResumoMes({ totais, className }: { totais: TotaisMes; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-3 gap-3", className)}>
      <NumeroResumo rotulo="Arrecadado" valor={<Dinheiro valor={totais.arrecadado} />} ponto="bg-sucesso" />
      <NumeroResumo
        rotulo={totais.atrasados > 0 ? `Em aberto (${totais.atrasados} atrasado${totais.atrasados === 1 ? "" : "s"})` : "Em aberto"}
        valor={<Dinheiro valor={totais.emAberto} />}
        ponto={totais.emAberto > 0 ? "bg-destructive" : undefined}
      />
      <NumeroResumo
        rotulo="Pagaram"
        valor={
          <>
            {totais.pagos}
            <span className="ml-1 text-base tracking-normal text-muted-foreground">de {totais.cobrados}</span>
          </>
        }
      />
    </dl>
  );
}

/**
 * Um número do resumo: valor grande de traço fino e rótulo embaixo, com
 * um pontinho colorido quando o número tem significado (entrou/devendo).
 * Sem caixa em volta, como a campanha dos jogos.
 */
export function NumeroResumo({
  rotulo,
  valor,
  ponto,
}: {
  rotulo: string;
  valor: React.ReactNode;
  ponto?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col-reverse gap-1.5">
      <dt className="flex items-start gap-1.5 text-xs leading-tight text-muted-foreground">
        {ponto && <span className={cn("mt-1 size-1.5 shrink-0 rounded-full", ponto)} />}
        {rotulo}
      </dt>
      <dd className="font-numero text-[1.375rem] whitespace-nowrap sm:text-4xl">{valor}</dd>
    </div>
  );
}

/** "R$ 120,00" com o "R$" pequeno, para o número caber em três colunas no celular. */
export function Dinheiro({ valor, sinal }: { valor: number; sinal?: boolean }) {
  const texto = formatarReais(Math.abs(valor)).replace(/^R\$\s*/, "");
  const prefixo = valor < 0 ? "−" : sinal && valor > 0 ? "+" : "";
  return (
    <>
      <span className="mr-0.5 align-[0.35em] text-xs tracking-normal text-muted-foreground">R$</span>
      {prefixo}
      {texto}
    </>
  );
}
