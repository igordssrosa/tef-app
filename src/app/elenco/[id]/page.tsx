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
import { Button } from "@/components/ui/button";
import { DadosPessoais } from "./dados-pessoais";
import { MensalidadesMembro } from "./mensalidades-membro";
import { listarGolsDoMembro } from "@/lib/gols/dados";
import { listarJogosDisputados } from "@/lib/presencas/dados";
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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-4 md:p-8">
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
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
        <FotoMembro
          url={membro.foto_url}
          nome={nome}
          sizes="176px"
          prioridade
          className={`w-40 shrink-0 rounded-3xl sm:w-44 ${membro.ativo ? "" : "grayscale"}`}
        />

        <div className="flex flex-1 items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="titulo-pagina">{nome}</h1>
            {membro.apelido && membro.apelido !== membro.nome && (
              <p className="text-sm text-muted-foreground">{membro.nome}</p>
            )}
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              {[
                membro.eh_jogador && (membro.posicao ? ROTULO_POSICAO[membro.posicao] : "Jogador"),
                membro.eh_diretor && (membro.cargo_diretoria || "Diretoria"),
                !membro.ativo && "Inativo",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {membro.numero_camisa !== null && membro.eh_jogador && (
            <span className="font-numero shrink-0 text-7xl text-foreground/80" aria-label={`Camisa ${membro.numero_camisa}`}>
              {membro.numero_camisa}
            </span>
          )}
        </div>
      </section>

      <SoDiretoria>
        <Button
          variant="outline"
          className="h-10 w-full sm:w-fit"
          nativeButton={false}
          render={<Link href={`/elenco/${membro.id}/editar`} />}
        >
          <Pencil />
          Editar
        </Button>
      </SoDiretoria>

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

/** Uma linha da tabela por temporada. */
type Numeros = { jogos: number; gols: number; assistencias: number };

/**
 * Números do jogador: jogos disputados, gols, assistências e média de
 * gols por jogo (total e por temporada) + os jogos em que participou de gol.
 */
async function GolsDoMembro({ membro }: { membro: MembroPublico }) {
  const [participacoes, disputados] = await Promise.all([
    listarGolsDoMembro(membro.id),
    listarJogosDisputados(membro.id),
  ]);

  const total: Numeros = { jogos: disputados.length, gols: 0, assistencias: 0 };
  const porTemporada = new Map<number, Numeros>();
  const daTemporada = (ano: number) => {
    let n = porTemporada.get(ano);
    if (!n) porTemporada.set(ano, (n = { jogos: 0, gols: 0, assistencias: 0 }));
    return n;
  };
  for (const jogo of disputados) daTemporada(jogo.temporada).jogos++;
  for (const { jogo, gols, assistencias } of participacoes) {
    total.gols += gols.length;
    total.assistencias += assistencias.length;
    daTemporada(jogo.temporada).gols += gols.length;
    daTemporada(jogo.temporada).assistencias += assistencias.length;
  }

  // Diretor que não joga e nunca entrou em campo: nada a mostrar.
  if (!membro.eh_jogador && total.jogos === 0 && participacoes.length === 0) return null;

  const temporadas = [...porTemporada.entries()].sort((a, b) => b[0] - a[0]);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[15px] font-semibold tracking-tight">Pelo TEF</h2>

      <div className="grid grid-cols-4 border-y py-5">
        <Numero valor={total.jogos} rotulo={total.jogos === 1 ? "jogo" : "jogos"} />
        <Numero valor={total.gols} rotulo={total.gols === 1 ? "gol" : "gols"} />
        <Numero valor={total.assistencias} rotulo="assist." />
        <Numero valor={media(total)} rotulo="gols/jogo" />
      </div>

      {temporadas.length > 1 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="p-2 pl-0 text-left font-medium">Temporada</th>
                <th className="p-2 font-medium" title="Jogos disputados">J</th>
                <th className="p-2 font-medium" title="Gols">G</th>
                <th className="p-2 font-medium" title="Assistências">A</th>
                <th className="p-2 pr-0 text-right font-medium" title="Média de gols por jogo">Média</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {temporadas.map(([ano, n]) => (
                <tr key={ano} className="text-center tabular-nums">
                  <td className="p-2 pl-0 text-left font-medium">{ano}</td>
                  <td className="p-2">{n.jogos}</td>
                  <td className="p-2">{n.gols}</td>
                  <td className="p-2">{n.assistencias}</td>
                  <td className="p-2 pr-0 text-right">{media(n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {participacoes.length > 0 && (
        <ul className="flex flex-col divide-y">
          {participacoes.map(({ jogo, gols, assistencias }) => {
            const detalhes = ordenarGols(gols).map(detalheGol).filter(Boolean).join(" · ");
            const resumo = [
              gols.length ? `${gols.length} ${gols.length === 1 ? "gol" : "gols"}` : null,
              assistencias.length ? `${assistencias.length} assist.` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={jogo.id}>
                <Link
                  href={`/jogos/${jogo.id}`}
                  className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60"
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
                  <span className="shrink-0 text-right text-sm font-medium tabular-nums">{resumo}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {total.jogos === 0 && participacoes.length === 0 && (
        <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
          Ainda sem jogos registrados pelo TEF.
        </p>
      )}
    </section>
  );
}

/** Média de gols por jogo disputado ("0,67"), ou "–" sem jogos. */
function media({ jogos, gols }: Numeros) {
  if (jogos === 0) return "–";
  return (gols / jogos).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Numero({ valor, rotulo }: { valor: number | string; rotulo: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-numero text-4xl sm:text-5xl">{valor}</span>
      <span className="text-xs text-muted-foreground">{rotulo}</span>
    </div>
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
