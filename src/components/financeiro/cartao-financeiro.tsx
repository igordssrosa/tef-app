import Link from "next/link";
import { ChevronRight, Wallet } from "lucide-react";
import { listarMensalidadesDoMes } from "@/lib/financeiro/dados";
import { mesAtual, rotuloMes, somarMes, visivelNoFinanceiro } from "@/lib/financeiro/tipos";
import { ResumoMes } from "./resumo-mes";

/**
 * Resumo do mês no Início. Só é renderizado dentro de <SoDiretoria>
 * (e o banco só entrega mensalidades para a diretoria).
 */
export async function CartaoFinanceiro() {
  const mes = mesAtual();
  const itens = (await listarMensalidadesDoMes(mes).catch(() => [])).filter(visivelNoFinanceiro);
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
    </section>
  );
}
