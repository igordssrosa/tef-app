import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listarMembrosPublicos } from "@/lib/membros/dados";
import { SoDiretoria } from "@/components/so-diretoria";
import { Button } from "@/components/ui/button";
import { ListaElenco } from "./lista-elenco";

export const metadata: Metadata = {
  title: "Elenco",
  description: "Jogadores e diretoria do TEF Futebol Clube.",
};

export default async function PaginaElenco() {
  // Vem do cache (igual para todos os visitantes).
  const membros = await listarMembrosPublicos();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Elenco</h1>
        <SoDiretoria>
          <Button nativeButton={false} render={<Link href="/elenco/novo" />}>
            <Plus />
            Novo
          </Button>
        </SoDiretoria>
      </div>

      <ListaElenco membros={membros} />
    </div>
  );
}
