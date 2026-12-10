import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { listarMensalidadesDoMes } from "@/lib/financeiro/dados";
import { lerSaldo } from "@/lib/caixa/dados";
import {
  mesAtual,
  rotuloMes,
  somarMes,
  visivelNoFinanceiro,
} from "@/lib/financeiro/tipos";
import { cn } from "@/lib/utils";
import { TituloSecao } from "@/components/titulo";
import { Dinheiro, ResumoMes } from "./resumo-mes";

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
    <section className="flex flex-col gap-4">
      <TituloSecao
        titulo={
          <span className="first-letter:uppercase">
            Financeiro de {rotuloMes(mes)}
          </span>
        }
        href="/financeiro"
        link="Abrir"
      />
      {itens.length === 0 ? (
        <Link
          href="/financeiro"
          className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground transition-colors hover:bg-muted/60"
        >
          As mensalidades deste mês ainda não foram geradas.
        </Link>
      ) : (
        <>
          <ResumoMes totais={totais} />
          {totais.devendo > 0 && (
            <p className="text-xs text-muted-foreground">
              {totais.devendo}{" "}
              {totais.devendo === 1 ? "jogador devendo" : "jogadores devendo"}
              {totais.atrasados > 0 && `, ${totais.atrasados} com atraso`}.
            </p>
          )}
        </>
      )}
      {saldo && (
        <div className="border-t pt-1">
          <Link
            href="/financeiro?aba=caixa"
            className="-mx-2 flex items-center gap-2 rounded-xl px-2 py-3 text-sm transition-colors hover:bg-muted/60"
          >
            <span className="flex-1 text-muted-foreground">Saldo do caixa</span>
            <span
              className={cn(
                "font-numero text-2xl",
                saldo.saldo < 0 && "text-destructive",
              )}
            >
              <Dinheiro valor={saldo.saldo} />
            </span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        </div>
      )}
    </section>
  );
}
