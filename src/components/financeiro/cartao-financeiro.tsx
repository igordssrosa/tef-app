import Link from "next/link";
import { ChevronRight, Landmark, Wallet } from "lucide-react";
import { listarMensalidadesDoMes } from "@/lib/financeiro/dados";
import { lerSaldo } from "@/lib/caixa/dados";
import { formatarReais, mesAtual, rotuloMes, somarMes, visivelNoFinanceiro } from "@/lib/financeiro/tipos";
import { cn } from "@/lib/utils";
import { ResumoMes } from "./resumo-mes";

/**
 * Resumo do mês no Início. Só é renderizado dentro de <SoDiretoria>
 * (e o banco só entrega mensalidades para a diretoria).
 */
export async function CartaoFinanceiro() {
  const mes = mesAtual();
  const [mensalidades, saldo] = await Promise.all([
    listarMensalidadesDoMes(mes).catch(() => []),
    lerSaldo(),
  ]);
  const itens = mensalidades.filter(visivelNoFinanceiro);
  const totais = somarMes(itens);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <Wallet className="size-4" />
          <span className="first-letter:uppercase">Financeiro de {rotuloMes(mes)}</span>
        </h2>
        <Link href="/financeiro" className="flex items-center text-xs font-medium text-primary hover:underline">
          Abrir
          <ChevronRight className="size-3.5" />
        </Link>
      </div>
      {itens.length === 0 ? (
        <Link
          href="/financeiro"
          className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground hover:bg-muted/50"
        >
          As mensalidades deste mês ainda não foram geradas.
        </Link>
      ) : (
        <>
          <ResumoMes totais={totais} />
          {totais.devendo > 0 && (
            <p className="text-xs text-muted-foreground">
              {totais.devendo} {totais.devendo === 1 ? "jogador devendo" : "jogadores devendo"}
              {totais.atrasados > 0 && `, ${totais.atrasados} com atraso`}.
            </p>
          )}
        </>
      )}
      {saldo && (
        <Link
          href="/financeiro?aba=caixa"
          className="flex items-center gap-2 rounded-xl border bg-card p-3 text-sm transition-colors hover:bg-muted/50"
        >
          <Landmark className="size-4 text-muted-foreground" />
          <span className="flex-1">Saldo do caixa</span>
          <span className={cn("font-bold tabular-nums", saldo.saldo < 0 && "text-destructive")}>
            {formatarReais(saldo.saldo)}
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      )}
    </section>
  );
}
