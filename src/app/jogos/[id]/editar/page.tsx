import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { buscarJogoCompleto, listarAdversarios } from "@/lib/jogos/dados";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import { paraFormularioJogo } from "@/lib/jogos/tipos";
import { Carregando } from "@/components/carregando";
import { FormJogo } from "@/components/jogos/form-jogo";
import { atualizarJogo } from "../../actions";
import { BotaoExcluirJogo } from "./botao-excluir";

export const metadata: Metadata = { title: "Editar jogo" };

export default function PaginaEditarJogo({ params }: PageProps<"/jogos/[id]/editar">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Editar jogo</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo params={params} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ params }: Pick<PageProps<"/jogos/[id]/editar">, "params">) {
  await exigirSessao();
  const { id } = await params;
  const [jogo, adversarios, competicoes] = await Promise.all([
    buscarJogoCompleto(id),
    listarAdversarios(),
    listarCompeticoes(),
  ]);
  if (!jogo) notFound();

  const adversario = adversarios.find((a) => a.id === jogo.adversario_id);

  return (
    <>
      <FormJogo
        acao={atualizarJogo.bind(null, jogo.id)}
        valoresIniciais={paraFormularioJogo(jogo)}
        adversarios={adversarios}
        competicoes={competicoes.map(({ id, nome, temporada }) => ({ id, nome, temporada }))}
        voltarPara={`/jogos/${jogo.id}`}
      />
      <BotaoExcluirJogo id={jogo.id} adversario={adversario?.nome ?? "adversário"} />
    </>
  );
}
