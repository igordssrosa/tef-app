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
  Users,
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
import { Presenca } from "@/components/jogos/presenca";
import { FotoMembro } from "@/components/membros/foto-membro";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { listarPresencasDoJogo } from "@/lib/presencas/dados";
import { listarLancamentosDoJogo } from "@/lib/caixa/dados";
import { formatarReais } from "@/lib/financeiro/tipos";
import { arredondar } from "@/lib/caixa/tipos";
import { ConteudoLancamento } from "@/components/financeiro/caixa";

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

      {/* Dinheiro do jogo (campo, juiz...): só a diretoria; o banco só entrega para ela. */}
      <SoDiretoria>
        <Suspense>
          <CaixaDoJogo jogoId={jogo.id} />
        </Suspense>
      </SoDiretoria>

      <Suspense fallback={<Carregando />}>
        <GolsDoJogo jogo={jogo} />
      </Suspense>
    </>
  );
}

/**
 * Gols e presença do jogo. Visitante vê a lista de quem marcou e de quem
 * jogou; a diretoria logada vê duas abas: a súmula (+1 / −1 por jogador)
 * e "Quem jogou" (marcar/desmarcar).
 */
async function GolsDoJogo({ jogo }: { jogo: JogoPublico }) {
  const [gols, membros, presentes] = await Promise.all([
    listarGolsDoJogo(jogo.id),
    listarMembrosPublicos(),
    listarPresencasDoJogo(jogo.id),
  ]);
  const autores = Object.fromEntries(membros.map((m) => [m.id, paraAutor(m)]));
  const jogaram = presentes
    .map((id) => autores[id])
    .filter((a): a is AutorGol => !!a)
    .sort(ordemDaLista);

  const publico = (
    <>
      {gols.length > 0 && (
        <section className="flex flex-col gap-3 rounded-xl border p-4">
          <h2 className="flex items-center justify-between font-semibold">
            Gols do TEF
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-sm font-bold text-primary-foreground tabular-nums">
              {gols.length}
            </span>
          </h2>
          <ListaGols gols={gols} autores={autores} />
        </section>
      )}
      {jogaram.length > 0 && <QuemJogou jogadores={jogaram} />}
    </>
  );

  // Só jogo realizado tem súmula e lista de quem jogou (o banco recusa
  // em W.O., agendado ou cancelado). Agendado: a diretoria vê a dica.
  if (jogo.status !== "realizado") {
    if (jogo.status !== "agendado") return null;
    return (
      <SoDiretoria>
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          A súmula de gols e a lista de quem jogou abrem quando o jogo estiver como{" "}
          <strong>Realizado</strong>: edite o jogo e lance o placar.
        </p>
      </SoDiretoria>
    );
  }

  // Na súmula e na presença: jogadores ativos + quem já participou deste
  // jogo (mesmo que hoje esteja inativo). Ordem fixa (os botões não
  // "pulam" ao tocar): por nome, goleiros por último.
  const participaram = new Set([
    ...presentes,
    ...gols.flatMap((g) => [g.membro_id, g.assistencia_id]),
  ]);
  const jogadores: JogadorSumula[] = membros
    .filter((m) => (m.eh_jogador && m.ativo) || participaram.has(m.id))
    .map(paraAutor)
    .sort(ordemDaLista);

  // Quem fez gol ou deu assistência fica marcado e travado na presença.
  const travados: Record<string, "gol" | "assistencia"> = {};
  for (const g of gols) {
    if (g.assistencia_id) travados[g.assistencia_id] ??= "assistencia";
  }
  for (const g of gols) {
    if (g.membro_id) travados[g.membro_id] = "gol";
  }

  return (
    <SoDiretoria fallback={publico}>
      <Tabs defaultValue="sumula" className="gap-4">
        <TabsList className="h-11 w-full group-data-horizontal/tabs:h-11">
          <TabsTrigger value="sumula" className="h-full">
            <Goal />
            Súmula
            <span className="tabular-nums text-muted-foreground">{gols.length}</span>
          </TabsTrigger>
          <TabsTrigger value="presenca" className="h-full">
            <Users />
            Quem jogou
            <span className="tabular-nums text-muted-foreground">{presentes.length}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sumula" keepMounted className="text-base">
          <Sumula
            jogoId={jogo.id}
            golsPro={jogo.gols_pro ?? 0}
            gols={gols}
            jogadores={jogadores}
          />
        </TabsContent>
        <TabsContent value="presenca" keepMounted className="text-base">
          <Presenca
            jogoId={jogo.id}
            jogadores={jogadores}
            presentes={presentes}
            travados={travados}
          />
        </TabsContent>
      </Tabs>
    </SoDiretoria>
  );
}

/** Por nome, goleiros por último. */
function ordemDaLista(a: AutorGol, b: AutorGol) {
  return (
    Number(a.posicao === "goleiro") - Number(b.posicao === "goleiro") ||
    a.nome.localeCompare(b.nome, "pt-BR")
  );
}

/** Visitante: quem jogou, com foto e link para o perfil. */
function QuemJogou({ jogadores }: { jogadores: AutorGol[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="flex items-center justify-between font-semibold">
        Quem jogou
        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-sm font-bold text-secondary-foreground tabular-nums">
          {jogadores.length}
        </span>
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {jogadores.map((j) => (
          <li key={j.id}>
            <Link
              href={`/elenco/${j.id}`}
              className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-muted/50"
            >
              <FotoMembro url={j.foto_url} nome={j.nome} sizes="32px" className="size-8 shrink-0 rounded-full" />
              <span className="truncate text-sm font-medium">{j.nome}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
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
    <section className="flex flex-col gap-1 rounded-xl border border-aviso/30 bg-aviso/10 p-4 text-sm">
      <h2 className="flex items-center gap-1.5 font-semibold">
        <Lock className="size-3.5" />
        Observações internas
      </h2>
      <p className="whitespace-pre-line">{jogo.observacoes_internas}</p>
    </section>
  );
}

async function CaixaDoJogo({ jogoId }: { jogoId: string }) {
  const lancamentos = await listarLancamentosDoJogo(jogoId);
  if (lancamentos.length === 0) return null;
  const saldo = lancamentos.reduce((t, l) => t + (l.tipo === "entrada" ? l.valor : -l.valor), 0);
  return (
    <section className="flex flex-col gap-2 rounded-xl border p-4">
      <h2 className="flex items-center justify-between gap-2 font-semibold">
        <span className="flex items-center gap-1.5">
          <Lock className="size-3.5" />
          Caixa do jogo
        </span>
        <span className={arredondar(saldo) < 0 ? "text-destructive tabular-nums" : "text-sucesso tabular-nums"}>
          {formatarReais(arredondar(saldo))}
        </span>
      </h2>
      <ul className="flex flex-col divide-y">
        {lancamentos.map((l) => (
          <li key={l.id} className="flex items-center gap-3 py-2">
            <ConteudoLancamento l={l} />
          </li>
        ))}
      </ul>
      <Link
        href={`/financeiro?mes=${lancamentos[0].data.slice(0, 7)}&aba=caixa`}
        className="text-sm text-primary hover:underline"
      >
        Abrir no caixa
      </Link>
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
