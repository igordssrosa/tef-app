import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { valoresVaziosCompeticao } from "@/lib/competicoes/tipos";
import { Carregando } from "@/components/carregando";
import { FormCompeticao } from "@/components/competicoes/form-competicao";
import { criarCompeticao } from "../actions";

export const metadata: Metadata = { title: "Nova competição" };

export default function PaginaNovaCompeticao() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Nova competição</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  await exigirSessao();
  return (
    <FormCompeticao
      acao={criarCompeticao}
      valoresIniciais={valoresVaziosCompeticao()}
      voltarPara="/competicoes"
    />
  );
}
