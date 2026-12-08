"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { Search, UserX } from "lucide-react";
import { permissoes, useSessao } from "@/components/sessao-provider";
import { FotoMembro } from "@/components/membros/foto-membro";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ROTULO_POSICAO,
  nomeExibicao,
  type MembroPublico,
} from "@/lib/membros/tipos";

type Aba = "jogadores" | "diretoria" | "inativos";

/** Ignora acentos e maiúsculas na busca ("joao" acha "João"). */
function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function ListaElenco({ membros }: { membros: MembroPublico[] }) {
  const [aba, setAba] = useState<Aba>("jogadores");
  const [busca, setBusca] = useState("");

  const visiveis = useMemo(() => {
    const termo = normalizar(busca.trim());
    return membros
      .filter((m) => {
        if (aba === "inativos") return !m.ativo;
        if (!m.ativo) return false;
        return aba === "jogadores" ? m.eh_jogador : m.eh_diretor;
      })
      .filter(
        (m) =>
          !termo ||
          normalizar(m.nome).includes(termo) ||
          normalizar(m.apelido ?? "").includes(termo),
      )
      .sort((a, b) =>
        nomeExibicao(a).localeCompare(nomeExibicao(b), "pt-BR"),
      );
  }, [membros, aba, busca]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Tabs value={aba} onValueChange={(v) => setAba(v as Aba)}>
          <TabsList className="h-10 w-full sm:w-fit">
            <TabsTrigger value="jogadores" className="px-3">
              Jogadores
            </TabsTrigger>
            <TabsTrigger value="diretoria" className="px-3">
              Diretoria
            </TabsTrigger>
            {/* Aba de inativos: só para a diretoria logada. */}
            <Suspense>
              <AbaInativos />
            </Suspense>
          </TabsList>
        </Tabs>

        <div className="relative sm:ml-auto sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por nome ou apelido"
            aria-label="Buscar no elenco"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="h-10 pl-9"
          />
        </div>
      </div>

      {visiveis.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          <UserX className="size-4 shrink-0" />
          {busca ? "Ninguém encontrado com essa busca." : "Ninguém por aqui ainda."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visiveis.map((m) => (
            <li key={m.id}>
              <CardMembro membro={m} aba={aba} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AbaInativos() {
  const { ehDiretoria } = permissoes(useSessao());
  if (!ehDiretoria) return null;
  return (
    <TabsTrigger value="inativos" className="px-3">
      Inativos
    </TabsTrigger>
  );
}

function CardMembro({ membro: m, aba }: { membro: MembroPublico; aba: Aba }) {
  const nome = nomeExibicao(m);
  // Na aba Diretoria mostra o cargo; nas outras, a posição.
  const detalhe =
    aba === "diretoria"
      ? m.cargo_diretoria || "Diretoria"
      : m.posicao
        ? ROTULO_POSICAO[m.posicao]
        : m.eh_diretor
          ? m.cargo_diretoria || "Diretoria"
          : null;

  return (
    <Link
      href={`/elenco/${m.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <div className="relative">
        <FotoMembro
          url={m.foto_url}
          nome={nome}
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
          className={m.ativo ? undefined : "grayscale"}
        />
        {m.numero_camisa !== null && aba !== "diretoria" && (
          <span className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-sidebar text-sm font-bold text-sidebar-foreground shadow">
            {m.numero_camisa}
          </span>
        )}
      </div>
      <div className="flex flex-col p-3">
        <span className="truncate font-semibold group-hover:text-primary">
          {nome}
        </span>
        {detalhe && (
          <span className="truncate text-xs text-muted-foreground">
            {detalhe}
          </span>
        )}
      </div>
    </Link>
  );
}
