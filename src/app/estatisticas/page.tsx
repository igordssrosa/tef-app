import { Suspense } from "react";
import type { Metadata } from "next";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import {
  listarArtilharia,
  listarAssistencias,
  listarEstatisticasTime,
} from "@/lib/estatisticas/dados";
import { Carregando } from "@/components/carregando";
import { BaixarComFiltros } from "@/components/relatorios/baixar-com-filtros";
import { PainelEstatisticas } from "./painel-estatisticas";

export const metadata: Metadata = {
  title: "Estatísticas",
  description: "Campanha, artilharia, assistências e retrospecto do TEF Futebol Clube.",
  openGraph: {
    title: "Estatísticas | TEF Futebol Clube",
    description: "Campanha, artilharia, assistências e retrospecto do TEF Futebol Clube.",
  },
};

export default async function PaginaEstatisticas() {
  // Tudo vem do cache (igual para todos os visitantes).
  const [linhas, artilharia, assistencias, jogos, competicoes] = await Promise.all([
    listarEstatisticasTime(),
    listarArtilharia(),
    listarAssistencias(),
    listarJogosPublicos(),
    listarCompeticoes(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Estatísticas</h1>
        {/* Lê os filtros do endereço: só existe na hora da visita. */}
        <Suspense fallback={null}>
          <BaixarComFiltros
            rotulo="Artilharia e assistências"
            caminho="/relatorios/artilharia"
            filtros={["temporada", "tipo", "competicao"]}
          />
        </Suspense>
      </div>
      {/* Os filtros leem o endereço, que só existe na hora da visita. */}
      <Suspense fallback={<Carregando />}>
        <PainelEstatisticas
          linhas={linhas}
          artilharia={artilharia}
          assistencias={assistencias}
          // Só os jogos com resultado interessam aqui.
          jogos={jogos.filter((j) => j.resultado !== null)}
          competicoes={competicoes.map(({ id, nome, temporada }) => ({ id, nome, temporada }))}
        />
      </Suspense>
    </div>
  );
}
