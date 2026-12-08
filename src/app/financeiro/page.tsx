import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { EmConstrucao } from "@/components/em-construcao";
import { Carregando } from "@/components/carregando";

export const metadata: Metadata = { title: "Financeiro" };

// Privada: o proxy exige login e exigirSessao() confere de novo no servidor.
export default function PaginaFinanceiro() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

async function Conteudo() {
  const sessao = await exigirSessao();
  return (
    <EmConstrucao titulo="Financeiro" fase={6}>
      <p className="text-sm text-muted-foreground">
        Você entrou como <strong className="capitalize">{sessao.papel}</strong>.
      </p>
    </EmConstrucao>
  );
}
