import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { Carregando } from "@/components/carregando";
import { FormAdversario } from "@/components/adversarios/form-adversario";

export const metadata: Metadata = { title: "Novo adversário" };

export default function PaginaNovoAdversario() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 p-4 md:p-8">
      <h1 className="titulo-pagina">Novo adversário</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  await exigirSessao(); // rota privada: confere login e papel no servidor
  return <FormAdversario />;
}
