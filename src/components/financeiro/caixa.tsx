import {
  ArrowDownLeft,
  ArrowUpRight,
  Paperclip,
} from "lucide-react";
import { dataNumerica } from "@/lib/datas";
import { formatarReais } from "@/lib/financeiro/tipos";
import {
  ROTULO_CATEGORIA,
  type Lancamento,
  type ResumoCaixa,
  type Saldo,
} from "@/lib/caixa/tipos";
import { cn } from "@/lib/utils";
import { Dinheiro, NumeroResumo } from "./resumo-mes";

/*
 * Peças visuais do caixa (sem estado): usadas na aba Caixa do
 * Financeiro, no Início e no detalhe do jogo.
 */

/** Saldo de todo o histórico, em destaque (número grande, sem caixa). */
export function CartaoSaldo({ saldo }: { saldo: Saldo }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="rotulo">Saldo do caixa</h2>
      <p
        className={cn("font-numero text-6xl md:text-7xl", saldo.saldo < 0 && "text-destructive")}
      >
        <Dinheiro valor={saldo.saldo} />
      </p>
      <p className="text-sm text-muted-foreground">
        Entrou {formatarReais(saldo.entradas)} · saiu {formatarReais(saldo.saidas)} desde o começo
      </p>
    </section>
  );
}

/** Entradas, saídas e resultado do mês. */
export function ResumoCaixaMes({ resumo }: { resumo: ResumoCaixa }) {
  return (
    <dl className="grid grid-cols-3 gap-3 border-t pt-4">
      <NumeroResumo rotulo="Entradas" valor={<Dinheiro valor={resumo.entradas} />} ponto="bg-sucesso" />
      <NumeroResumo
        rotulo="Saídas"
        valor={<Dinheiro valor={resumo.saidas} />}
        ponto={resumo.saidas > 0 ? "bg-destructive" : undefined}
      />
      <NumeroResumo
        rotulo="Resultado do mês"
        valor={<Dinheiro valor={resumo.resultado} sinal />}
        ponto={resumo.resultado < 0 ? "bg-destructive" : resumo.resultado > 0 ? "bg-sucesso" : undefined}
      />
    </dl>
  );
}

/**
 * Para onde foi o dinheiro: uma barra por categoria, da maior para a
 * menor. Barras em CSS (sem biblioteca): cabem bem no celular e o número
 * fica escrito ao lado, então a cor não é a única pista.
 */
export function SaidasPorCategoria({ resumo }: { resumo: ResumoCaixa }) {
  const itens = resumo.saidasPorCategoria;
  if (itens.length === 0) return null;
  const maior = itens[0].total;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[15px] font-semibold tracking-tight">Para onde foi o dinheiro</h2>
      <ul className="flex flex-col gap-3.5">
        {itens.map((i) => {
          const parte = resumo.saidas > 0 ? Math.round((i.total / resumo.saidas) * 100) : 0;
          return (
            <li key={i.categoria} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>{ROTULO_CATEGORIA[i.categoria]}</span>
                <span className="tabular-nums">
                  <span className="font-medium">{formatarReais(i.total)}</span>
                  <span className="ml-1.5 text-xs text-muted-foreground">{parte}%</span>
                </span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div
                  className="h-full rounded-full bg-foreground/70"
                  style={{ width: `${Math.max((i.total / maior) * 100, 2)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Conteúdo de uma linha de lançamento (quem usa decide se é botão ou não). */
export function ConteudoLancamento({ l }: { l: Pick<Lancamento, "tipo" | "categoria" | "valor" | "data" | "descricao" | "comprovante_path"> }) {
  const entrada = l.tipo === "entrada";
  const Icone = entrada ? ArrowDownLeft : ArrowUpRight;
  return (
    <>
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full",
          entrada ? "bg-sucesso/10 text-sucesso" : "bg-muted text-muted-foreground",
        )}
        aria-label={entrada ? "Entrada" : "Saída"}
      >
        <Icone className="size-[18px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className="truncate font-medium">{l.descricao || ROTULO_CATEGORIA[l.categoria]}</span>
        <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
          {ROTULO_CATEGORIA[l.categoria]} · {dataNumerica(l.data)}
          {l.comprovante_path && <Paperclip className="size-3 shrink-0" aria-label="Com comprovante" />}
        </span>
      </span>
      <span className={cn("shrink-0 font-medium tabular-nums", entrada ? "text-sucesso" : "text-foreground")}>
        {entrada ? "+" : "−"}
        {formatarReais(l.valor)}
      </span>
    </>
  );
}
