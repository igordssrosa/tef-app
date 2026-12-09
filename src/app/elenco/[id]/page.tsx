import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { buscarMembroPublico } from "@/lib/membros/dados";
import {
  ROTULO_POSICAO,
  nomeExibicao,
  type MembroPublico,
} from "@/lib/membros/tipos";
import { FotoMembro } from "@/components/membros/foto-membro";
import { SoDiretoria } from "@/components/so-diretoria";
import { Carregando } from "@/components/carregando";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DadosPessoais } from "./dados-pessoais";
import { MensalidadesMembro } from "./mensalidades-membro";
import { listarGolsDoMembro } from "@/lib/gols/dados";
import { detalheGol, ordenarGols } from "@/lib/gols/tipos";
import { ROTULO_TIPO_JOGO, textoConfronto } from "@/lib/jogos/tipos";
import { dataNumerica } from "@/lib/datas";
import { BadgeResultado } from "@/components/jogos/badge-resultado";

export async function generateMetadata({
  params,
}: PageProps<"/elenco/[id]">): Promise<Metadata> {
  const { id } = await params;
  const membro = await buscarMembroPublico(id);
  if (!membro) return { title: "Membro não encontrado" };

  const nome = nomeExibicao(membro);
  const descricao = descrever(membro);
  return {
    title: nome,
    description: descricao,
    // Prévia bonita no WhatsApp: nome + foto.
    openGraph: {
      title: `${nome} | TEF Futebol Clube`,
      description: descricao,
      type: "profile",
      images: membro.foto_url ? [{ url: membro.foto_url, width: 512, height: 512 }] : undefined,
    },
  };
}

export default function PaginaMembro({ params }: PageProps<"/elenco/[id]">) {
  // O id só é conhecido na hora da visita: lido dentro de <Suspense>.
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      <Link
        href="/elenco"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Elenco
      </Link>
      <Suspense fallback={<Carregando />}>
        <Perfil params={params} />
      </Suspense>
    </div>
  );
}

async function Perfil({ params }: Pick<PageProps<"/elenco/[id]">, "params">) {
  const { id } = await params;
  const membro = await buscarMembroPublico(id);
  if (!membro) notFound();

  const nome = nomeExibicao(membro);

  return (
    <>
      <section className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
        <div className="relative w-48 shrink-0 sm:w-40">
          <FotoMembro
            url={membro.foto_url}
            nome={nome}
            sizes="192px"
            prioridade
            className={`rounded-2xl ${membro.ativo ? "" : "grayscale"}`}
          />
          {membro.numero_camisa !== null && membro.eh_jogador && (
            <span className="absolute -right-2 -bottom-2 flex size-12 items-center justify-center rounded-full border-4 border-background bg-sidebar text-lg font-bold text-sidebar-foreground">
              {membro.numero_camisa}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <h1 className="text-2xl font-bold tracking-tight">{nome}</h1>
          {membro.apelido && membro.apelido !== membro.nome && (
            <p className="-mt-2 text-sm text-muted-foreground">{membro.nome}</p>
          )}
          <div className="flex flex-wrap justify-center gap-1.5 sm:justify-start">
            {membro.eh_jogador && (
              <Badge>
                {membro.posicao ? ROTULO_POSICAO[membro.posicao] : "Jogador"}
              </Badge>
            )}
            {membro.eh_diretor && (
              <Badge variant="secondary">
                {membro.cargo_diretoria || "Diretoria"}
              </Badge>
            )}
            {!membro.ativo && <Badge variant="outline">Inativo</Badge>}
          </div>
        </div>

        <SoDiretoria>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={`/elenco/${membro.id}/editar`} />}
          >
            <Pencil />
            Editar
          </Button>
        </SoDiretoria>
      </section>

      {/* Só a diretoria logada vê (e o banco só entrega para ela). */}
      <SoDiretoria>
        <DadosPessoais id={membro.id} />
        <MensalidadesMembro id={membro.id} ehJogador={membro.eh_jogador} />
      </SoDiretoria>

      <Suspense fallback={<Carregando />}>
        <GolsDoMembro membro={membro} />
      </Suspense>
    </>
  );
}

/** Total de gols, gols por temporada e os jogos em que marcou. */
async function GolsDoMembro({ membro }: { membro: MembroPublico }) {
  const jogos = await listarGolsDoMembro(membro.id);
  const total = jogos.reduce((soma, j) => soma + j.gols.length, 0);

  // Diretor que não joga e nunca marcou: nada a mostrar.
  if (total === 0 && !membro.eh_jogador) return null;

  const porTemporada = new Map<number, number>();
  for (const { jogo, gols } of jogos) {
    porTemporada.set(jogo.temporada, (porTemporada.get(jogo.temporada) ?? 0) + gols.length);
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Gols</h2>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border p-4">
        <div className="flex flex-col">
          <span className="text-4xl font-black tabular-nums">{total}</span>
          <span className="text-sm text-muted-foreground">
            {total === 1 ? "gol pelo TEF" : "gols pelo TEF"}
          </span>
        </div>
        {porTemporada.size > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {[...porTemporada.entries()]
              .sort((a, b) => b[0] - a[0])
              .map(([ano, n]) => (
                <li key={ano}>
                  <Badge variant="secondary" className="tabular-nums">
                    {ano}: {n} {n === 1 ? "gol" : "gols"}
                  </Badge>
                </li>
              ))}
          </ul>
        )}
      </div>

      {jogos.length > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border">
          {jogos.map(({ jogo, gols }) => {
            const detalhes = ordenarGols(gols).map(detalheGol).filter(Boolean).join(" · ");
            return (
              <li key={jogo.id}>
                <Link
                  href={`/jogos/${jogo.id}`}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
                >
                  {jogo.resultado && <BadgeResultado resultado={jogo.resultado} />}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{textoConfronto(jogo)}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {dataNumerica(jogo.data)} ·{" "}
                      {jogo.competicao_nome ?? ROTULO_TIPO_JOGO.amistoso}
                      {detalhes && ` · ${detalhes}`}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {gols.length} {gols.length === 1 ? "gol" : "gols"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {total === 0 && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Ainda sem gols pelo TEF.
        </p>
      )}
    </section>
  );
}

function descrever(m: MembroPublico) {
  const partes: string[] = [];
  if (m.eh_jogador) {
    partes.push(m.posicao ? ROTULO_POSICAO[m.posicao] : "Jogador");
    if (m.numero_camisa !== null) partes.push(`camisa ${m.numero_camisa}`);
  }
  if (m.eh_diretor) partes.push(m.cargo_diretoria || "Diretoria");
  return `${partes.join(" · ")} do TEF Futebol Clube.`;
}
