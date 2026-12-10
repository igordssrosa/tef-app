import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { dataCurta, horario } from "@/lib/datas";
import {
  ROTULO_RESULTADO,
  ROTULO_TIPO_JOGO,
  textoPenaltis,
  type JogoPublico,
  type Resultado,
} from "@/lib/jogos/tipos";
import { Escudo, NomeClube } from "@/components/escudo";
import { cn } from "@/lib/utils";

const COR_RESULTADO: Record<Resultado, string> = {
  V: "bg-vitoria text-vitoria-foreground",
  E: "bg-empate text-empate-foreground",
  D: "bg-derrota text-derrota-foreground",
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

/** Escudo do adversário; sem imagem, as iniciais num círculo. */
function EscudoAdversario({ jogo, className }: { jogo: JogoPublico; className?: string }) {
  if (jogo.adversario_escudo_url) {
    return (
      <span aria-hidden className={cn("relative block shrink-0", className)}>
        <Image src={jogo.adversario_escudo_url} alt="" fill sizes="64px" className="object-contain" />
      </span>
    );
  }
  const iniciais = jogo.adversario_nome
    .split(/\s+/)
    .filter((p) => p.length > 2 || /\d/.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "font-placar grid shrink-0 place-items-center rounded-full bg-white/10 text-xl ring-1 ring-white/20",
        className,
      )}
    >
      {iniciais || jogo.adversario_nome[0]}
    </span>
  );
}

/**
 * Faixa do topo do Início: o último resultado como placar de estádio,
 * sobre as linhas do campo, e o próximo jogo logo abaixo.
 */
export function PlacarInicio({
  ultimo,
  proximo,
}: {
  ultimo: JogoPublico | undefined;
  proximo: JogoPublico | undefined;
}) {
  return (
    <section className="fundo-campo text-noite-foreground">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-6 pb-6 md:px-8 md:pt-10">
        {/* Escudo e nome já aparecem no cabeçalho (celular) e no menu lateral. */}
        {ultimo ? <Placar jogo={ultimo} /> : !proximo && <SemJogos />}
        {proximo && <ProximoJogo jogo={proximo} destaque={!ultimo} />}
      </div>
    </section>
  );
}

function Placar({ jogo }: { jogo: JogoPublico & { resultado: Resultado | null } }) {
  const wo = jogo.status === "wo_vitoria" || jogo.status === "wo_derrota";
  const penaltis = textoPenaltis(jogo);

  return (
    <Link
      href={`/jogos/${jogo.id}`}
      className="group flex flex-col gap-4 rounded-2xl focus-visible:ring-3 focus-visible:ring-white/40 focus-visible:outline-none"
    >
      <p className="text-sm text-white/70">Último resultado</p>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-700">
        <div className="flex min-w-0 flex-col items-center gap-2">
          <Escudo className="size-14 md:size-16" />
          <span className="text-sm font-semibold">TEF</span>
        </div>

        <p className="font-placar flex items-baseline text-[5.5rem] md:text-9xl" aria-label={
          wo ? "W.O." : `${jogo.gols_pro} a ${jogo.gols_contra}`
        }>
          {wo ? (
            <span className="text-6xl md:text-7xl">W.O.</span>
          ) : (
            <>
              {jogo.gols_pro}
              <span className="mx-2 text-5xl text-white/45 md:text-6xl">x</span>
              {jogo.gols_contra}
            </>
          )}
        </p>

        <div className="flex min-w-0 flex-col items-center gap-2">
          <EscudoAdversario jogo={jogo} className="size-14 md:size-16" />
          <span className="w-full truncate text-center text-sm font-semibold">{jogo.adversario_nome}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm text-white/75">
        {jogo.resultado && (
          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", COR_RESULTADO[jogo.resultado])}>
            {ROTULO_RESULTADO[jogo.resultado]}
          </span>
        )}
        <span>
          {contexto(jogo)}, {data(jogo)}
        </span>
        {penaltis && <span>{penaltis}</span>}
      </div>
    </Link>
  );
}

function ProximoJogo({ jogo, destaque }: { jogo: JogoPublico; destaque: boolean }) {
  const quando = [data(jogo), horario(jogo.horario)].filter(Boolean).join(", ");
  return (
    <Link
      href={`/jogos/${jogo.id}`}
      className={cn(
        "flex items-center gap-3 rounded-xl bg-white/8 p-3 ring-1 ring-white/10 transition-colors hover:bg-white/12",
        destaque && "p-4",
      )}
    >
      <EscudoAdversario jogo={jogo} className="size-10" />
      <div className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="text-xs text-white/65">Próximo jogo</span>
        <span className="truncate font-semibold">TEF x {jogo.adversario_nome}</span>
        <span className="truncate text-xs text-white/65">
          {[contexto(jogo), jogo.local].filter(Boolean).join(", ")}
        </span>
      </div>
      <span className="font-placar shrink-0 text-right text-2xl first-letter:uppercase">{quando}</span>
      <ChevronRight className="size-4 shrink-0 text-white/50" />
    </Link>
  );
}

function SemJogos() {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <Escudo className="size-20" />
      <p className="titulo-pagina">
        <NomeClube />
      </p>
      <p className="text-sm text-white/70">Nenhum jogo cadastrado ainda.</p>
    </div>
  );
}
