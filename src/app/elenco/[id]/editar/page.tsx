import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { buscarMembroCompleto } from "@/lib/membros/dados";
import { nomeExibicao, paraFormulario } from "@/lib/membros/tipos";
import { Carregando } from "@/components/carregando";
import { FormMembro } from "@/components/membros/form-membro";
import { atualizarMembro } from "../../actions";
import { BotaoExcluir } from "./botao-excluir";

export const metadata: Metadata = { title: "Editar membro" };

export default function PaginaEditarMembro({
  params,
}: PageProps<"/elenco/[id]/editar">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:p-8">
      <Suspense fallback={<Carregando />}>
        <Conteudo params={params} />
      </Suspense>
    </div>
  );
}

async function Conteudo({
  params,
}: Pick<PageProps<"/elenco/[id]/editar">, "params">) {
  await exigirSessao();
  const { id } = await params;
  const membro = await buscarMembroCompleto(id);
  if (!membro) notFound();

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">
        Editar {nomeExibicao(membro)}
      </h1>
      <FormMembro
        acao={atualizarMembro.bind(null, membro.id)}
        valoresIniciais={paraFormulario(membro)}
        fotoAtual={membro.foto_url}
        voltarPara={`/elenco/${membro.id}`}
        edicao
      />
      <BotaoExcluir id={membro.id} nome={nomeExibicao(membro)} />
    </>
  );
}
