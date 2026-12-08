import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { buscarCompeticao } from "@/lib/competicoes/dados";
import { paraFormularioCompeticao } from "@/lib/competicoes/tipos";
import { Carregando } from "@/components/carregando";
import { FormCompeticao } from "@/components/competicoes/form-competicao";
import { atualizarCompeticao } from "../../actions";
import { BotaoExcluirCompeticao } from "./botao-excluir";

export const metadata: Metadata = { title: "Editar competição" };

export default function PaginaEditarCompeticao({
  params,
}: PageProps<"/competicoes/[id]/editar">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Editar competição</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo params={params} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ params }: Pick<PageProps<"/competicoes/[id]/editar">, "params">) {
  await exigirSessao();
  const { id } = await params;
  const competicao = await buscarCompeticao(id);
  if (!competicao) notFound();

  return (
    <>
      <FormCompeticao
        acao={atualizarCompeticao.bind(null, competicao.id)}
        valoresIniciais={paraFormularioCompeticao(competicao)}
        voltarPara={`/competicoes/${competicao.id}`}
      />
      <BotaoExcluirCompeticao id={competicao.id} nome={competicao.nome} />
    </>
  );
}
