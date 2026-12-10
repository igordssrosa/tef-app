"use client";

import { useState, useTransition } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import { gerarMensalidades } from "@/app/financeiro/actions";
import { rotuloMes } from "@/lib/financeiro/tipos";
import { Mensagem } from "@/components/mensagem";
import { Button } from "@/components/ui/button";

/** "Gerar mensalidades do mês" (só aparece quando falta alguém). */
export function BotaoGerar({ mes, faltam }: { mes: string; faltam: number }) {
  const [pendente, iniciar] = useTransition();
  const [resultado, setResultado] = useState<{ ok?: string; erro?: string }>({});

  function gerar() {
    setResultado({});
    iniciar(async () => {
      try {
        setResultado(await gerarMensalidades(mes));
      } catch (e) {
        const digest = (e as { digest?: unknown } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
        console.error("[financeiro]", e);
        setResultado({ erro: "Sem conexão com o servidor. Confira a internet e tente de novo." });
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      {faltam > 0 && (
        // Duas linhas no celular: o texto quebra em vez de sair do botão.
        <Button
          className="h-auto min-h-12 gap-3 py-2 text-base whitespace-normal"
          disabled={pendente}
          onClick={gerar}
        >
          {pendente ? <Loader2 className="animate-spin" /> : <CalendarPlus />}
          <span className="flex flex-col items-start text-left leading-tight sm:flex-row sm:items-baseline sm:gap-1.5">
            <span>Gerar mensalidades de {rotuloMes(mes).split(" ")[0]}</span>
            <span className="text-sm opacity-70">
              {faltam} {faltam === 1 ? "jogador" : "jogadores"}
            </span>
          </span>
        </Button>
      )}
      <Mensagem erro={resultado.erro} ok={resultado.ok} />
    </div>
  );
}
