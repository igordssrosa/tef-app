import type { Metadata } from "next";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import {
  listarArtilharia,
  listarAssistencias,
  listarEstatisticasTime,
} from "@/lib/estatisticas/dados";
import { montarRanking, somarCampanha } from "@/lib/estatisticas/tipos";
import { PlacarInicio } from "@/components/inicio/placar-inicio";
import { TituloSecao } from "@/components/titulo";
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
      <PlacarInicio ultimo={ultimo} proximo={proximo} />

      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-4 pt-6 md:p-8">
        {/* Só a diretoria logada vê (lido na hora, fora do cache público). */}
        <SoDiretoria>
          <CartaoFinanceiro />
        </SoDiretoria>

        {temporada && (
          <>
            <section className="flex flex-col gap-3">
              <TituloSecao
                titulo={`Temporada ${temporada}`}
                href={`/estatisticas?temporada=${temporada}`}
                link="Estatísticas"
              />
              <ResumoCampanha campanha={campanha} />
            </section>

            <section className="flex flex-col gap-3">
              <TituloSecao
                titulo={`Artilheiros de ${temporada}`}
                href={`/estatisticas?temporada=${temporada}`}
                link="Ver todos"
              />
              <ListaRanking itens={artilheiros} limite={5} />
            </section>

            {garcons.length > 0 && (
              <section className="flex flex-col gap-3">
                <TituloSecao
                  titulo={`Assistências de ${temporada}`}
                  href={`/estatisticas?temporada=${temporada}`}
                  link="Ver todos"
                />
                <ListaRanking itens={garcons} tipo="assistencias" limite={5} />
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
