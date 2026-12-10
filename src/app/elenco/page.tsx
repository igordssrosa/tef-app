import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listarMembrosPublicos } from "@/lib/membros/dados";
import { SoDiretoria } from "@/components/so-diretoria";
import { Button } from "@/components/ui/button";
import { Carregando } from "@/components/carregando";
import { ListaElenco } from "./lista-elenco";

export const metadata: Metadata = {
  title: "Elenco",
  description: "Jogadores e diretoria do TEF Futebol Clube.",
};

export default async function PaginaElenco() {
  // Vem do cache (igual para todos os visitantes).
  const membros = await listarMembrosPublicos();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <div className="flex items-end justify-between gap-2">
        <h1 className="titulo-pagina">Elenco</h1>
        <SoDiretoria>
          <Button nativeButton={false} render={<Link href="/elenco/novo" />}>
            <Plus />
            Novo
          </Button>
        </SoDiretoria>
      </div>

      {/* Ordem e modo (grade/lista) ficam no endereço: só existe na hora da visita. */}
      <Suspense fallback={<Carregando />}>
        <ListaElenco membros={membros} />
      </Suspense>
    </div>
  );
}
