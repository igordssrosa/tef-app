import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Goal,
  Clock,
  Home,
  Lock,
  MapPin,
  Pencil,
  Trophy,
} from "lucide-react";
import { buscarJogoCompleto, buscarJogoPublico } from "@/lib/jogos/dados";
import { dataLonga, dataNumerica, horario } from "@/lib/datas";
import {
  ROTULO_MANDO,
  ROTULO_RESULTADO,
  ROTULO_STATUS_JOGO,
  ROTULO_TIPO_JOGO,
  textoConfronto,
  textoPenaltis,
  type JogoPublico,
} from "@/lib/jogos/tipos";
import { Escudo } from "@/components/escudo";
import { BadgeResultado } from "@/components/jogos/badge-resultado";
import { SoDiretoria } from "@/components/so-diretoria";
import { Carregando } from "@/components/carregando";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { iniciais, nomeExibicao, type MembroPublico } from "@/lib/membros/tipos";
import { listarMembrosPublicos } from "@/lib/membros/dados";
import { listarGolsDoJogo } from "@/lib/gols/dados";
import { ListaGols, resumoAutores, type AutorGol } from "@/components/jogos/lista-gols";
import { Sumula, type JogadorSumula } from "@/components/jogos/sumula";

export async function generateMetadata({
  params,
}: PageProps<"/jogos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const jogo = await buscarJogoPublico(id);
  if (!jogo) return { title: "Jogo não encontrado" };

  const titulo = textoConfronto(jogo);
  const descricao = descrever(jogo);
  // Prévia no WhatsApp: "TEF 3 x 1 Unidos FC" + data e competição.
  return {
    title: titulo,
    description: descricao,
    openGraph: { title: `${titulo} | TEF Futebol Clube`, description: descricao },
  };
}

export default function PaginaJogo({ params }: PageProps<"/jogos/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 md:p-8">
      <Link
        href="/jogos"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Jogos
      </Link>
      <Suspense fallback={<Carregando />}>
        <Detalhe params={params} />
      </Suspense>
    </div>
  );
}

async function Detalhe({ params }: Pick<PageProps<"/jogos/[id]">, "params">) {
  const { id } = await params;
  const jogo = await buscarJogoPublico(id);
  if (!jogo) notFound();

  const penaltis = textoPenaltis(jogo);
  const ehWo = jogo.status === "wo_vitoria" || jogo.status === "wo_derrota";

  return (
    <>
      {/* Placar */}
      <section className="flex flex-col items-center gap-3 rounded-2xl bg-sidebar p-5 text-sidebar-foreground">
        <span className="text-center text-xs text-sidebar-foreground/70">
          {jogo.tipo === "oficial"
            ? [jogo.competicao_nome, jogo.fase].filter(Boolean).join(" · ")
            : ROTULO_TIPO_JOGO.amistoso}
        </span>

        <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Time nome="TEF">
            <Escudo className="size-14 text-base" />
          </Time>

          <div className="flex flex-col items-center">
            {jogo.status === "realizado" ? (
              <span className="text-4xl font-black tabular-nums">
                {jogo.gols_pro} <span className="text-sidebar-foreground/50">x</span>{" "}
                {jogo.gols_contra}
              </span>
            ) : (
              <span className="text-2xl font-bold text-sidebar-foreground/60">
                {ehWo ? "W.O." : "x"}
              </span>
            )}
          </div>

          <Time nome={jogo.adversario_nome}>
            <span className="grid size-14 place-items-center rounded-full bg-white/15 text-base font-bold">
              {iniciais(jogo.adversario_nome)}
            </span>
          </Time>
        </div>

        {jogo.status === "realizado" && (
          <Suspense>
            <AutoresNoPlacar jogoId={jogo.id} />
          </Suspense>
        )}

        {penaltis && <span className="text-sm text-sidebar-foreground/80">{penaltis}</span>}

        <div className="flex items-center gap-2">
          {jogo.resultado ? (
            <>
              <BadgeResultado resultado={jogo.resultado} />
              <span className="text-sm font-semibold">{ROTULO_RESULTADO[jogo.resultado]}</span>
            </>
          ) : (
            <Badge variant="secondary">{ROTULO_STATUS_JOGO[jogo.status]}</Badge>
          )}
        </div>
      </section>

      <SoDiretoria>
        <Button
          variant="outline"
          className="h-11 w-full sm:w-fit sm:self-end"
          nativeButton={false}
          render={<Link href={`/jogos/${jogo.id}/editar`} />}
        >
          <Pencil />
          Editar jogo
        </Button>
      </SoDiretoria>

      {/* Informações */}
      <ul className="flex flex-col divide-y rounded-xl border text-sm">
        <Info icone={CalendarDays}>
          <span className="first-letter:uppercase">{dataLonga(jogo.data)}</span>
        </Info>
        {jogo.horario && <Info icone={Clock}>{horario(jogo.horario)}</Info>}
        {jogo.local && <Info icone={MapPin}>{jogo.local}</Info>}
        {jogo.mando && <Info icone={Home}>{ROTULO_MANDO[jogo.mando]}</Info>}
        {jogo.competicao_id && (
          <Info icone={Trophy}>
            <Link href={`/competicoes/${jogo.competicao_id}`} className="font-medium text-primary hover:underline">
              {jogo.competicao_nome}
            </Link>
            {jogo.fase && <span className="text-muted-foreground"> · {jogo.fase}</span>}
          </Info>
        )}
      </ul>

      {/* Só a diretoria logada vê (e o banco só entrega para ela). */}
      <SoDiretoria>
        <Suspense>
          <ObservacoesInternas id={jogo.id} />
        </Suspense>
      </SoDiretoria>

      <Suspense fallback={<Carregando />}>
        <GolsDoJogo jogo={jogo} />
      </Suspense>
    </>
  );
}

/**
 * Gols do jogo. Visitante vê só a lista de quem marcou; a diretoria
 * logada vê a súmula com +1 / −1 por jogador.
 */
async function GolsDoJogo({ jogo }: { jogo: JogoPublico }) {
  const [gols, membros] = await Promise.all([
    listarGolsDoJogo(jogo.id),
    listarMembrosPublicos(),
  ]);
  const autores = Object.fromEntries(membros.map((m) => [m.id, paraAutor(m)]));

  const publico =
    gols.length > 0 ? (
      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2 className="flex items-center justify-between font-semibold">
          Gols do TEF
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-sm font-bold text-primary-foreground tabular-nums">
            {gols.length}
          </span>
        </h2>
        <ListaGols gols={gols} autores={autores} />
      </section>
    ) : null;

  // Só jogo realizado tem súmula (o banco recusa gol em W.O., agendado
  // ou cancelado). Agendado: a diretoria vê a dica de como abrir.
  if (jogo.status !== "realizado") {
    if (jogo.status !== "agendado") return null;
    return (
      <SoDiretoria>
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          A súmula de gols abre quando o jogo estiver como <strong>Realizado</strong>:
          edite o jogo e lance o placar.
        </p>
      </SoDiretoria>
    );
  }

  // Na súmula: jogadores ativos + quem já marcou neste jogo (mesmo que
  // hoje esteja inativo). Ordem fixa (os botões não "pulam" ao tocar):
  // por nome, goleiros por último.
  const marcaram = new Set(gols.map((g) => g.membro_id));
  const jogadores: JogadorSumula[] = membros
    .filter((m) => (m.eh_jogador && m.ativo) || marcaram.has(m.id))
    .map(paraAutor)
    .sort(
      (a, b) =>
        Number(a.posicao === "goleiro") - Number(b.posicao === "goleiro") ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );

  return (
    <SoDiretoria fallback={publico}>
      <Sumula
        jogoId={jogo.id}
        golsPro={jogo.gols_pro ?? 0}
        gols={gols}
        jogadores={jogadores}
      />
    </SoDiretoria>
  );
}

function paraAutor(m: MembroPublico): AutorGol {
  return {
    id: m.id,
    nome: nomeExibicao(m),
    foto_url: m.foto_url,
    numero_camisa: m.numero_camisa,
    posicao: m.posicao,
  };
}

/** Autores embaixo do TEF no placar, como nos apps de futebol. */
async function AutoresNoPlacar({ jogoId }: { jogoId: string }) {
  const [gols, membros] = await Promise.all([
    listarGolsDoJogo(jogoId),
    listarMembrosPublicos(),
  ]);
  if (gols.length === 0) return null;
  const nomes = Object.fromEntries(membros.map((m) => [m.id, nomeExibicao(m)]));
  return (
    <ul className="flex w-full flex-col gap-1 border-t border-white/10 pt-3 text-xs text-sidebar-foreground/85">
      {resumoAutores(gols, nomes).map((a) => (
        <li key={a.chave} className="flex items-center gap-1.5">
          <Goal className="size-3.5 shrink-0" />
          <span className="font-semibold">{a.nome}</span>
          {a.detalhe && <span className="text-sidebar-foreground/60">{a.detalhe}</span>}
        </li>
      ))}
    </ul>
  );
}

async function ObservacoesInternas({ id }: { id: string }) {
  const jogo = await buscarJogoCompleto(id);
  if (!jogo?.observacoes_internas) return null;
  return (
    <section className="flex flex-col gap-1 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <h2 className="flex items-center gap-1.5 font-semibold">
        <Lock className="size-3.5" />
        Observações internas
      </h2>
      <p className="whitespace-pre-line">{jogo.observacoes_internas}</p>
    </section>
  );
}

function Time({ nome, children }: { nome: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      {children}
      <span className="line-clamp-2 text-sm font-semibold">{nome}</span>
    </div>
  );
}

function Info({
  icone: Icone,
  children,
}: {
  icone: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Icone className="size-4 shrink-0 text-muted-foreground" />
      <span>{children}</span>
    </li>
  );
}

function descrever(j: JogoPublico) {
  const partes = [dataNumerica(j.data)];
  if (j.tipo === "oficial" && j.competicao_nome) {
    partes.push([j.competicao_nome, j.fase].filter(Boolean).join(" · "));
  } else {
    partes.push("Amistoso");
  }
  if (j.resultado) partes.push(ROTULO_RESULTADO[j.resultado]);
  else if (j.status === "cancelado") partes.push("Cancelado");
  const penaltis = textoPenaltis(j);
  if (penaltis) partes.push(penaltis.toLowerCase());
  return partes.join(" · ");
}
