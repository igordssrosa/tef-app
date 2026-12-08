import { ShieldCheck } from "lucide-react";
import { Escudo } from "@/components/escudo";
import { SoDiretoria } from "@/components/so-diretoria";
import { EmConstrucao } from "@/components/em-construcao";

/**
 * Início (provisório). Próximo jogo, último resultado, resumo da temporada
 * e artilharia chegam nas próximas fases.
 */
export default function Inicio() {
  return (
    <>
      <section className="flex flex-col items-center gap-2 bg-sidebar px-4 pt-6 pb-8 text-center text-sidebar-foreground md:pt-10">
        <Escudo className="size-20 text-xl" />
        <h1 className="text-2xl font-bold tracking-tight">TEF Futebol Clube</h1>
        <p className="text-sm opacity-70">Central da Diretoria</p>
      </section>

      <EmConstrucao titulo="Início" fase={5}>
        {/* Exemplo de conteúdo que só a diretoria logada vê. */}
        <SoDiretoria>
          <p className="flex items-center gap-2 rounded-xl bg-primary/10 p-4 text-sm text-primary">
            <ShieldCheck className="size-4 shrink-0" />
            Você está na área da diretoria: botões de edição vão aparecer aqui.
          </p>
        </SoDiretoria>
      </EmConstrucao>
    </>
  );
}
