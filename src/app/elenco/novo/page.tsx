import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { Carregando } from "@/components/carregando";
import { FormMembro } from "@/components/membros/form-membro";
import { criarMembro } from "../actions";

export const metadata: Metadata = { title: "Novo membro" };

export default function PaginaNovoMembro() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Novo membro</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  await exigirSessao(); // rota privada: confere login e papel no servidor
  return <FormMembro acao={criarMembro} voltarPara="/elenco" />;
}
