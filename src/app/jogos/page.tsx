import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import { SoDiretoria } from "@/components/so-diretoria";
import { Carregando } from "@/components/carregando";
import { BaixarComFiltros } from "@/components/relatorios/baixar-com-filtros";
import { Button } from "@/components/ui/button";
import { ListaJogos } from "./lista-jogos";

export const metadata: Metadata = {
  title: "Jogos",
  description: "Agenda e resultados do TEF Futebol Clube.",
};

export default async function PaginaJogos() {
  // Vêm do cache (iguais para todos os visitantes).
  const [jogos, competicoes] = await Promise.all([
    listarJogosPublicos(),
    listarCompeticoes(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Jogos</h1>
        <div className="flex gap-2">
          {/* Lê os filtros do endereço: só existe na hora da visita. */}
          <Suspense fallback={null}>
            <BaixarComFiltros
              rotulo="Jogos e resultados"
              caminho="/relatorios/jogos"
              filtros={["temporada", "tipo", "competicao", "resultado"]}
            />
          </Suspense>
          <SoDiretoria>
            <Button nativeButton={false} render={<Link href="/jogos/novo" />}>
              <Plus />
              Novo
            </Button>
          </SoDiretoria>
        </div>
      </div>

      {/* Os filtros leem o endereço, que só existe na hora da visita. */}
      <Suspense fallback={<Carregando />}>
        <ListaJogos
          jogos={jogos}
          competicoes={competicoes.map(({ id, nome, temporada }) => ({ id, nome, temporada }))}
        />
      </Suspense>
    </div>
  );
}
