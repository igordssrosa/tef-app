"use client";

import { useId, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import { TEMA_PADRAO, assinarTema, lerTema, salvarTema, type Tema } from "@/lib/tema";

const OPCOES: { tema: Tema; rotulo: string; icone: LucideIcon }[] = [
  { tema: "claro", rotulo: "Claro", icone: Sun },
  { tema: "escuro", rotulo: "Escuro", icone: Moon },
  { tema: "automatico", rotulo: "Automático", icone: Monitor },
];

/**
 * Três botões: Claro, Escuro e Automático (segue o aparelho).
 * No servidor não dá para saber a escolha (está no aparelho): a primeira
 * pintura marca "Automático" e o React corrige logo ao carregar. A cor da
 * página em si já sai certa, pelo script do <head>.
 */
export function SeletorTema({
  className,
  classeAtivo = "bg-background text-foreground shadow-xs ring-1 ring-border",
}: {
  className?: string;
  /** Cor do botão escolhido (o menu lateral usa as cores dele). */
  classeAtivo?: string;
}) {
  const atual = useSyncExternalStore(assinarTema, lerTema, () => TEMA_PADRAO);
  // O menu lateral e a aba "Mais" mostram um seletor cada: ids diferentes.
  const idRotulo = useId();

  return (
    <div className={cn("px-3", className)}>
      <p id={idRotulo} className="mb-1.5 text-xs text-muted-foreground">
        Tema
      </p>
      <div
        role="radiogroup"
        aria-labelledby={idRotulo}
        className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
      >
        {OPCOES.map(({ tema, rotulo, icone: Icone }) => {
          const ativo = atual === tema;
          return (
            <button
              key={tema}
              type="button"
              role="radio"
              aria-checked={ativo}
              onClick={() => salvarTema(tema)}
              className={cn(
                "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium transition-colors",
                ativo ? classeAtivo : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icone className="size-4" aria-hidden />
              {rotulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}
