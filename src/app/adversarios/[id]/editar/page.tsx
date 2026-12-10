import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { buscarAdversario } from "@/lib/jogos/dados";
import { ehUuid } from "@/lib/utils";
import { Carregando } from "@/components/carregando";
import { FormAdversario } from "@/components/adversarios/form-adversario";
import { BotaoExcluirAdversario } from "./botao-excluir";

export const metadata: Metadata = { title: "Editar adversário" };

export default function PaginaEditarAdversario({
  params,
}: PageProps<"/adversarios/[id]/editar">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 p-4 md:p-8">
      <h1 className="titulo-pagina">Editar adversário</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo params={params} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ params }: Pick<PageProps<"/adversarios/[id]/editar">, "params">) {
  await exigirSessao();
  const { id } = await params;
  const adversario = ehUuid(id) ? await buscarAdversario(id) : null;
  if (!adversario) notFound();

  return (
    <>
      <FormAdversario adversario={adversario} />
      <BotaoExcluirAdversario id={adversario.id} nome={adversario.nome} />
    </>
  );
}
