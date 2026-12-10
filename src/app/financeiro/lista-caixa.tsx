"use client";

import { useState } from "react";
import { ExternalLink, Plus, Users } from "lucide-react";
import type { Lancamento, ResumoCaixa } from "@/lib/caixa/tipos";
import { formatarReais, rotuloMes } from "@/lib/financeiro/tipos";
import { ConteudoLancamento } from "@/components/financeiro/caixa";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormLancamento, type OpcaoJogo } from "./form-lancamento";

/**
 * Lista do caixa no mês. Admin/tesoureiro lançam ("+ Lançamento") e tocam
 * num lançamento para editar ou apagar. O diretor só vê (e abre o
 * comprovante). As mensalidades pagas aparecem somadas numa linha só.
 */
export function ListaCaixa({
  lancamentos,
  resumo,
  mes,
  jogos,
  podeEditar,
}: {
  lancamentos: Lancamento[];
  resumo: ResumoCaixa;
  mes: string;
  jogos: OpcaoJogo[];
  podeEditar: boolean;
}) {
  // null = fechado; "novo" = criar; id = editar aquele lançamento.
  const [aberto, setAberto] = useState<string | null>(null);
  const editando = lancamentos.find((l) => l.id === aberto) ?? null;
  const vazio = lancamentos.length === 0 && resumo.mensalidades.quantidade === 0;

  return (
    <div className="flex flex-col gap-4">
      {podeEditar && (
        <Button className="h-12 text-base" onClick={() => setAberto("novo")}>
          <Plus />
          Lançamento
        </Button>
      )}

      {vazio ? (
        <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          Nada entrou nem saiu em {rotuloMes(mes)}.
          {podeEditar && " Toque em “+ Lançamento” para registrar um gasto ou uma entrada."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {resumo.mensalidades.quantidade > 0 && (
            <li>
              <div className="flex items-center gap-3 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sucesso/10 text-sucesso">
                  <Users className="size-[18px]" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">Mensalidades recebidas</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {resumo.mensalidades.quantidade}{" "}
                    {resumo.mensalidades.quantidade === 1 ? "pagamento feito" : "pagamentos feitos"} neste mês
                    (de qualquer mês de cobrança)
                  </span>
                </span>
                <span className="shrink-0 font-medium text-sucesso tabular-nums">
                  +{formatarReais(resumo.mensalidades.total)}
                </span>
              </div>
            </li>
          )}
          {lancamentos.map((l) => (
            <li key={l.id}>
              {podeEditar ? (
                <button
                  type="button"
                  onClick={() => setAberto(l.id)}
                  className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60"
                  aria-label={`Editar lançamento de ${formatarReais(l.valor)}`}
                >
                  <ConteudoLancamento l={l} />
                </button>
              ) : (
                <div className="flex items-center gap-3 py-3">
                  <ConteudoLancamento l={l} />
                  {l.comprovante_url && (
                    <a
                      href={l.comprovante_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grid size-9 shrink-0 place-items-center rounded-md text-primary hover:bg-muted"
                      aria-label="Ver comprovante"
                    >
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={aberto !== null} onOpenChange={(abrir) => !abrir && setAberto(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar lançamento" : "Novo lançamento"}</DialogTitle>
            <DialogDescription>
              {editando ? "Altere o que precisar ou apague o lançamento." : "Gasto ou entrada do caixa do time."}
            </DialogDescription>
          </DialogHeader>
          {aberto !== null && (
            <FormLancamento
              key={aberto}
              lancamento={editando}
              jogos={jogos}
              onPronto={() => setAberto(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
