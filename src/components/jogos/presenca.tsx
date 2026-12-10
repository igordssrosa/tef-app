"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Footprints, Goal } from "lucide-react";
import { salvarPresencas } from "@/app/jogos/presencas-actions";
import { ROTULO_POSICAO } from "@/lib/membros/tipos";
import { FotoMembro } from "@/components/membros/foto-membro";
import { Mensagem } from "@/components/mensagem";
import type { AutorGol } from "@/components/jogos/lista-gols";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  jogoId: string;
  /** Quem aparece na lista (elenco ativo + quem já está marcado). */
  jogadores: AutorGol[];
  /** ids de quem jogou (como está no banco). */
  presentes: string[];
  /** id → "gol" / "assist.": quem participou de gol fica marcado e travado. */
  travados: Record<string, "gol" | "assistencia">;
};

type Mudanca = { marcar: string[]; desmarcar: string[] };

/**
 * Lista "Quem jogou" da diretoria: um toque marca/desmarca. A tela muda
 * na hora (useOptimistic) e o servidor confirma; se der erro, volta ao
 * que está no banco e mostra a mensagem.
 */
export function Presenca({ jogoId, jogadores, presentes, travados }: Props) {
  const [naTela, aplicar] = useOptimistic(
    new Set(presentes),
    (atual: Set<string>, m: Mudanca) => {
      const novo = new Set(atual);
      m.marcar.forEach((id) => novo.add(id));
      m.desmarcar.forEach((id) => novo.delete(id));
      return novo;
    },
  );
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();

  const marcados = jogadores.filter((j) => naTela.has(j.id)).length;

  function salvar(m: Mudanca) {
    if (!m.marcar.length && !m.desmarcar.length) return;
    setErro(undefined);
    iniciar(async () => {
      aplicar(m);
      try {
        const r = await salvarPresencas(jogoId, m.marcar, m.desmarcar);
        if (r?.erro) setErro(r.erro);
      } catch (e) {
        // Redirecionamento (ex.: sessão expirou → /login) é do Next: deixa passar.
        const digest = (e as { digest?: unknown } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
        console.error("[presenca]", e);
        setErro("Sem conexão com o servidor. Confira a internet e tente de novo.");
      }
    });
  }

  function alternar(id: string) {
    if (travados[id]) return;
    salvar(naTela.has(id) ? { marcar: [], desmarcar: [id] } : { marcar: [id], desmarcar: [] });
  }

  const marcarTodos = () =>
    salvar({ marcar: jogadores.filter((j) => !naTela.has(j.id)).map((j) => j.id), desmarcar: [] });
  const desmarcarTodos = () =>
    salvar({
      marcar: [],
      desmarcar: jogadores.filter((j) => naTela.has(j.id) && !travados[j.id]).map((j) => j.id),
    });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-tight">Quem jogou</h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {marcados} {marcados === 1 ? "jogador" : "jogadores"}
        </span>
      </div>

      <Mensagem erro={erro} />

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11" onClick={marcarTodos} disabled={marcados === jogadores.length}>
          Marcar todos
        </Button>
        <Button
          variant="outline"
          className="h-11"
          onClick={desmarcarTodos}
          disabled={!jogadores.some((j) => naTela.has(j.id) && !travados[j.id])}
        >
          Desmarcar todos
        </Button>
      </div>

      {jogadores.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          Nenhum jogador ativo no elenco.
        </p>
      ) : (
        <ul className="flex flex-col divide-y border-y">
          {jogadores.map((j) => {
            const marcado = naTela.has(j.id);
            const trava = travados[j.id];
            return (
              <li key={j.id}>
                {/* Linha inteira é o botão: alvo grande para o dedo. */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={marcado}
                  aria-disabled={!!trava}
                  onClick={() => alternar(j.id)}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-3 py-2 text-left transition-colors",
                    trava ? "cursor-default" : "hover:bg-muted/40",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border-[1.5px]",
                      marcado ? "border-primary bg-primary text-primary-foreground" : "border-input",
                      trava && "opacity-70",
                    )}
                  >
                    {marcado && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <FotoMembro
                    url={j.foto_url}
                    nome={j.nome}
                    sizes="40px"
                    className={cn("size-10 shrink-0 rounded-full", !marcado && "opacity-60")}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{j.nome}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {trava
                        ? trava === "gol"
                          ? "Fez gol: entra sozinho"
                          : "Deu assistência: entra sozinho"
                        : [
                            j.numero_camisa !== null ? `#${j.numero_camisa}` : null,
                            j.posicao ? ROTULO_POSICAO[j.posicao] : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                  </span>
                  {trava === "gol" && <Goal className="size-4 shrink-0 text-primary" />}
                  {trava === "assistencia" && <Footprints className="size-4 shrink-0 text-primary" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
