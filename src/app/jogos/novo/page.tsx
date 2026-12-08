import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { listarAdversarios } from "@/lib/jogos/dados";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import { valoresVaziosJogo } from "@/lib/jogos/tipos";
import { ehUuid } from "@/lib/utils";
import { Carregando } from "@/components/carregando";
import { FormJogo } from "@/components/jogos/form-jogo";
import { criarJogo } from "../actions";

export const metadata: Metadata = { title: "Novo jogo" };

export default function PaginaNovoJogo({ searchParams }: PageProps<"/jogos/novo">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Novo jogo</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Conteudo({
  searchParams,
}: Pick<PageProps<"/jogos/novo">, "searchParams">) {
  await exigirSessao(); // rota privada: confere login e papel no servidor
  const [{ competicao }, adversarios, competicoes] = await Promise.all([
    searchParams,
    listarAdversarios(),
    listarCompeticoes(),
  ]);

  // Vindo da página de uma competição (?competicao=id): já deixa marcado.
  const competicaoId =
    typeof competicao === "string" && ehUuid(competicao) ? competicao : "";

  return (
    <FormJogo
      acao={criarJogo}
      valoresIniciais={valoresVaziosJogo(
        competicaoId ? { tipo: "oficial", competicao_id: competicaoId } : {},
      )}
      adversarios={adversarios}
      competicoes={competicoes.map(({ id, nome, temporada }) => ({ id, nome, temporada }))}
      voltarPara={competicaoId ? `/competicoes/${competicaoId}` : "/jogos"}
    />
  );
}
