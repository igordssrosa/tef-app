import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Medal, Pencil, Plus, Users } from "lucide-react";
import { buscarCompeticao } from "@/lib/competicoes/dados";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import { ROTULO_TIPO_COMPETICAO } from "@/lib/competicoes/tipos";
import { calcularCampanha } from "@/lib/jogos/tipos";
import { listarArtilharia, listarAssistencias } from "@/lib/estatisticas/dados";
import { montarRanking } from "@/lib/estatisticas/tipos";
import { ListaRanking } from "@/components/estatisticas/lista-ranking";
import { dataNumerica } from "@/lib/datas";
import { BadgeStatusCompeticao } from "@/components/competicoes/badge-status";
import { CartaoJogo } from "@/components/jogos/cartao-jogo";
import { ResumoCampanha } from "@/components/jogos/resumo-campanha";
import { SoDiretoria } from "@/components/so-diretoria";
import { Carregando } from "@/components/carregando";
import { Button } from "@/components/ui/button";

export async function generateMetadata({
  params,
}: PageProps<"/competicoes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const competicao = await buscarCompeticao(id);
  if (!competicao) return { title: "Competição não encontrada" };

  const jogos = (await listarJogosPublicos()).filter((j) => j.competicao_id === id);
  const c = calcularCampanha(jogos);
  const descricao = c.jogos
    ? `Campanha do TEF: ${c.v}V ${c.e}E ${c.d}D, ${c.gp} gols pró e ${c.gc} contra.`
    : `${competicao.temporada} · TEF Futebol Clube.`;
  return {
    title: competicao.nome,
    description: descricao,
    openGraph: { title: `${competicao.nome} | TEF Futebol Clube`, description: descricao },
  };
}

export default function PaginaCompeticao({ params }: PageProps<"/competicoes/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-4 md:p-8">
      <Link
        href="/competicoes"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Competições
      </Link>
      <Suspense fallback={<Carregando />}>
        <Detalhe params={params} />
      </Suspense>
    </div>
  );
}

async function Detalhe({ params }: Pick<PageProps<"/competicoes/[id]">, "params">) {
  const { id } = await params;
  const [competicao, todos, artilharia, assistencias] = await Promise.all([
    buscarCompeticao(id),
    listarJogosPublicos(),
    listarArtilharia(),
    listarAssistencias(),
  ]);
  if (!competicao) notFound();

  const jogos = todos.filter((j) => j.competicao_id === id);
  const campanha = calcularCampanha(jogos);
  const artilheiros = montarRanking(artilharia.filter((a) => a.competicao_id === id));
  const garcons = montarRanking(assistencias.filter((a) => a.competicao_id === id));
  // Em ordem cronológica: dá para "ler" a campanha de cima para baixo.
  const emOrdem = [...jogos].reverse();

  const periodo = [competicao.data_inicio, competicao.data_fim]
    .filter((d): d is string => !!d)
    .map(dataNumerica)
    .join(" a ");

  return (
    <>
      <section className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h1 className="titulo-pagina">{competicao.nome}</h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <BadgeStatusCompeticao status={competicao.status} />
              <span aria-hidden>·</span>
              <span>{competicao.temporada}</span>
              {competicao.tipo && (
                <>
                  <span aria-hidden>·</span>
                  <span>{ROTULO_TIPO_COMPETICAO[competicao.tipo]}</span>
                </>
              )}
            </div>
          </div>
          <SoDiretoria>
            <Button
              variant="outline"
              size="icon"
              aria-label="Editar competição"
              nativeButton={false}
              render={<Link href={`/competicoes/${competicao.id}/editar`} />}
            >
              <Pencil />
            </Button>
          </SoDiretoria>
        </div>

        {competicao.colocacao_final && (
          <p className="flex items-center gap-2 text-sm font-medium">
            <Medal className="size-4 text-destaque" />
            {competicao.colocacao_final}
          </p>
        )}

        {(competicao.organizador || periodo) && (
          <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
            {competicao.organizador && (
              <li className="flex items-center gap-2">
                <Users className="size-4" />
                Organização: {competicao.organizador}
              </li>
            )}
            {periodo && (
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4" />
                {periodo}
              </li>
            )}
          </ul>
        )}
        {competicao.observacoes && (
          <p className="text-sm whitespace-pre-line">{competicao.observacoes}</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight">Campanha</h2>
        <ResumoCampanha campanha={campanha} />
      </section>

      {artilheiros.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold tracking-tight">Artilheiros</h2>
          <ListaRanking itens={artilheiros} />
        </section>
      )}

      {garcons.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold tracking-tight">Assistências</h2>
          <ListaRanking itens={garcons} tipo="assistencias" />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-tight">
            Jogos <span className="ml-1 text-sm font-normal text-muted-foreground tabular-nums">{jogos.length}</span>
          </h2>
          <SoDiretoria>
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={<Link href={`/jogos/novo?competicao=${competicao.id}`} />}
            >
              <Plus />
              Jogo
            </Button>
          </SoDiretoria>
        </div>
        {emOrdem.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            Nenhum jogo cadastrado nesta competição.
          </p>
        ) : (
          <ul className="flex flex-col divide-y">
            {emOrdem.map((j) => (
              <li key={j.id}>
                <CartaoJogo jogo={j} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
