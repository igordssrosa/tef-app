import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { EmConstrucao } from "@/components/em-construcao";
import { Carregando } from "@/components/carregando";

export const metadata: Metadata = { title: "Configurações" };

// Privada e só para admin.
export default function PaginaConfiguracoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  await exigirSessao(["admin"]);
  return <EmConstrucao titulo="Configurações" fase={7} />;
}
