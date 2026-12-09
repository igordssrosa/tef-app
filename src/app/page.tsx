import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import {
  listarArtilharia,
  listarAssistencias,
  listarEstatisticasTime,
} from "@/lib/estatisticas/dados";
import { montarRanking, somarCampanha } from "@/lib/estatisticas/tipos";
import { Escudo, NomeClube } from "@/components/escudo";
import { CartaoJogo } from "@/components/jogos/cartao-jogo";
import { ResumoCampanha } from "@/components/jogos/resumo-campanha";
import { ListaRanking } from "@/components/estatisticas/lista-ranking";
import { SoDiretoria } from "@/components/so-diretoria";
import { CartaoFinanceiro } from "@/components/financeiro/cartao-financeiro";

export const metadata: Metadata = {
  description: "Jogos, resultados, elenco e estatísticas do TEF Futebol Clube.",
};

/**
 * Início: próximo jogo, último resultado, resumo da temporada e top 5
 * artilheiros e assistências. Tudo vem do cache (igual para todos os visitantes).
 */
export default async function Inicio() {
  const [jogos, linhas, artilharia, assistencias] = await Promise.all([
    listarJogosPublicos(),
    listarEstatisticasTime(),
    listarArtilharia(),
    listarAssistencias(),
  ]);

  // A lista vem do mais novo para o mais antigo.
  const proximo = jogos.findLast((j) => j.status === "agendado");
  const ultimo = jogos.find((j) => j.resultado !== null);

  // Temporada do resumo = a mais recente que já tem jogo realizado.
  const temporada = linhas.length ? Math.max(...linhas.map((l) => l.temporada)) : null;
  const campanha = somarCampanha(linhas.filter((l) => l.temporada === temporada));
  const artilheiros = montarRanking(artilharia.filter((a) => a.temporada === temporada));
  const garcons = montarRanking(assistencias.filter((a) => a.temporada === temporada));

  return (
    <>
      <section className="flex flex-col items-center gap-2 bg-sidebar px-4 pt-6 pb-8 text-center text-sidebar-foreground md:pt-10">
        <Escudo className="size-20 text-xl" />
        <h1 className="text-2xl font-bold tracking-tight">
          <NomeClube />
        </h1>
        <p className="text-sm opacity-70">Central da Diretoria</p>
      </section>

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-8">
        {/* Só a diretoria logada vê (lido na hora, fora do cache público). */}
        <SoDiretoria>
          <CartaoFinanceiro />
        </SoDiretoria>

        {!proximo && !ultimo && (
          <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            Nenhum jogo cadastrado ainda.
          </p>
        )}

        {proximo && (
          <Secao titulo="Próximo jogo" href="/jogos" link="Agenda">
            <CartaoJogo jogo={proximo} />
          </Secao>
        )}

        {ultimo && (
          <Secao titulo="Último resultado" href="/jogos" link="Resultados">
            <CartaoJogo jogo={ultimo} />
          </Secao>
        )}

        {temporada && (
          <>
            <Secao
              titulo={`Temporada ${temporada}`}
              href={`/estatisticas?temporada=${temporada}`}
              link="Estatísticas"
            >
              <ResumoCampanha campanha={campanha} />
            </Secao>

            <Secao
              titulo={`Artilheiros de ${temporada}`}
              href={`/estatisticas?temporada=${temporada}`}
              link="Ver todos"
            >
              <ListaRanking itens={artilheiros} limite={5} />
            </Secao>

            {garcons.length > 0 && (
              <Secao
                titulo={`Assistências de ${temporada}`}
                href={`/estatisticas?temporada=${temporada}`}
                link="Ver todos"
              >
                <ListaRanking itens={garcons} tipo="assistencias" limite={5} />
              </Secao>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Secao({
  titulo,
  href,
  link,
  children,
}: {
  titulo: string;
  href: string;
  link: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground">{titulo}</h2>
        <Link href={href} className="flex items-center text-xs font-medium text-primary hover:underline">
          {link}
          <ChevronRight className="size-3.5" />
        </Link>
      </div>
      {children}
    </section>
  );
}
