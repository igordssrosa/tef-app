import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { dataCurta, horario } from "@/lib/datas";
import {
  ROTULO_RESULTADO,
  ROTULO_TIPO_JOGO,
  textoPenaltis,
  type JogoPublico,
  type Resultado,
} from "@/lib/jogos/tipos";
import { Escudo, EscudoTime, NomeClube } from "@/components/escudo";
import { cn } from "@/lib/utils";

const COR_RESULTADO: Record<Resultado, string> = {
  V: "text-vitoria",
  E: "text-muted-foreground",
  D: "text-derrota",
};
const PONTO_RESULTADO: Record<Resultado, string> = {
  V: "bg-vitoria",
  E: "bg-empate",
  D: "bg-derrota",
};

/** "sáb, 21 de nov" (sem os pontos das abreviações). */
function data(j: JogoPublico) {
  return dataCurta(j.data).replace(/\./g, "");
}

function contexto(j: JogoPublico) {
  return j.tipo === "oficial"
    ? [j.competicao_nome, j.fase].filter(Boolean).join(", ")
    : ROTULO_TIPO_JOGO.amistoso;
}

/**
 * Topo do Início: o último resultado em destaque (escudos e placar grande,
 * de traço fino) e o próximo jogo logo abaixo, numa linha discreta.
 */
export function PlacarInicio({
  ultimo,
  proximo,
}: {
  ultimo: JogoPublico | undefined;
  proximo: JogoPublico | undefined;
}) {
  if (!ultimo && !proximo) return <SemJogos />;
  return (
    <section className="flex flex-col gap-4">
      {ultimo && <Placar jogo={ultimo} />}
      {proximo && <ProximoJogo jogo={proximo} />}
    </section>
  );
}

function Placar({ jogo }: { jogo: JogoPublico }) {
  const wo = jogo.status === "wo_vitoria" || jogo.status === "wo_derrota";
  const penaltis = textoPenaltis(jogo);

  return (
    <Link
      href={`/jogos/${jogo.id}`}
      className="group flex flex-col gap-6 rounded-3xl border bg-card px-5 pt-5 pb-6 transition-colors hover:border-foreground/15 md:px-8 md:pt-6 md:pb-8"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rotulo">Último resultado</span>
        <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
        <div className="flex min-w-0 flex-col items-center gap-2.5">
          <Escudo className="size-14 md:size-16" />
          <span className="text-sm font-medium">TEF</span>
        </div>

        <p
          className="font-numero flex items-center text-7xl md:text-8xl"
          aria-label={wo ? "W.O." : `${jogo.gols_pro} a ${jogo.gols_contra}`}
        >
          {wo ? (
            <span className="text-5xl tracking-tight md:text-6xl">W.O.</span>
          ) : (
            <>
              {jogo.gols_pro}
              <span className="mx-3 h-px w-5 bg-foreground/30 md:mx-4 md:w-7" />
              {jogo.gols_contra}
            </>
          )}
        </p>

        <div className="flex min-w-0 flex-col items-center gap-2.5">
          <EscudoTime
            url={jogo.adversario_escudo_url}
            nome={jogo.adversario_nome}
            className="size-14 text-base md:size-16"
          />
          <span className="w-full truncate text-center text-sm font-medium">{jogo.adversario_nome}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        {jogo.resultado && (
          <span className={cn("flex items-center gap-1.5 font-medium", COR_RESULTADO[jogo.resultado])}>
            <span className={cn("size-1.5 rounded-full", PONTO_RESULTADO[jogo.resultado])} />
            {ROTULO_RESULTADO[jogo.resultado]}
          </span>
        )}
        <span aria-hidden>·</span>
        <span>{contexto(jogo)}</span>
        <span aria-hidden>·</span>
        <span>{data(jogo)}</span>
        {penaltis && (
          <>
            <span aria-hidden>·</span>
            <span>{penaltis}</span>
          </>
        )}
      </div>
    </Link>
  );
}

function ProximoJogo({ jogo }: { jogo: JogoPublico }) {
  return (
    <Link
      href={`/jogos/${jogo.id}`}
      className="group flex items-center gap-4 rounded-2xl border px-4 py-3.5 transition-colors hover:bg-card"
    >
      <div className="flex shrink-0 items-center">
        <Escudo className="size-9 text-[10px]" />
        <EscudoTime
          url={jogo.adversario_escudo_url}
          nome={jogo.adversario_nome}
          className="-ml-2 size-9 bg-background text-[10px]"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="rotulo text-xs">Próximo jogo</span>
        <span className="truncate font-medium">{jogo.adversario_nome}</span>
        <span className="truncate text-xs text-muted-foreground">
          {[contexto(jogo), jogo.local].filter(Boolean).join(" · ")}
        </span>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="text-sm font-medium first-letter:uppercase">{data(jogo)}</span>
        {jogo.horario && (
          <span className="font-numero text-2xl">{horario(jogo.horario)}</span>
        )}
      </div>
    </Link>
  );
}

function SemJogos() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed py-10 text-center">
      <Escudo className="size-16" />
      <p className="text-lg font-semibold tracking-tight">
        <NomeClube />
      </p>
      <p className="text-sm text-muted-foreground">Nenhum jogo cadastrado ainda.</p>
    </div>
  );
}
