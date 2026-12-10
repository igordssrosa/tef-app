"use client";

import { Suspense, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, Search, UserX } from "lucide-react";
import { permissoes, useSessao } from "@/components/sessao-provider";
import { FotoMembro } from "@/components/membros/foto-membro";
import { Filtro } from "@/components/form/filtro";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  POSICOES,
  ROTULO_POSICAO,
  nomeExibicao,
  type MembroPublico,
  type Posicao,
} from "@/lib/membros/tipos";
import { cn, normalizarTexto } from "@/lib/utils";

type Aba = "jogadores" | "diretoria" | "inativos";
type Modo = "grade" | "lista";
type Ordem = "nome" | "numero" | "posicao";

const ORDENS: { valor: Ordem; rotulo: string }[] = [
  { valor: "nome", rotulo: "Nome" },
  { valor: "numero", rotulo: "Número" },
  { valor: "posicao", rotulo: "Posição" },
];

// ---------------------------------------------------------------------
// Grade ou lista: fica no endereço (?modo=lista) e é lembrado no aparelho.
// ---------------------------------------------------------------------
const CHAVE_MODO = "elenco-modo";
const ouvintesModo = new Set<() => void>();
function assinarModo(aviso: () => void) {
  ouvintesModo.add(aviso);
  return () => ouvintesModo.delete(aviso);
}
function lerModoSalvo(): Modo | null {
  const v = localStorage.getItem(CHAVE_MODO);
  return v === "lista" || v === "grade" ? v : null;
}
function salvarModo(modo: Modo) {
  localStorage.setItem(CHAVE_MODO, modo);
  ouvintesModo.forEach((aviso) => aviso());
}

/** Posição para ordenar: goleiro → atacante; sem posição no fim. */
function ordemPosicao(p: Posicao | null) {
  return p ? POSICOES.indexOf(p) : POSICOES.length;
}

export function ListaElenco({ membros }: { membros: MembroPublico[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [aba, setAba] = useState<Aba>("jogadores");
  const [busca, setBusca] = useState("");

  const modoSalvo = useSyncExternalStore(assinarModo, lerModoSalvo, () => null);
  const modoEndereco = params.get("modo");
  const modo: Modo =
    modoEndereco === "lista" || modoEndereco === "grade" ? modoEndereco : (modoSalvo ?? "grade");
  const ordemEndereco = params.get("ordem");
  const ordem: Ordem = ORDENS.some((o) => o.valor === ordemEndereco)
    ? (ordemEndereco as Ordem)
    : "nome";

  function mudarEndereco(chave: string, valor: string | null) {
    const novos = new URLSearchParams(params);
    if (valor) novos.set(chave, valor);
    else novos.delete(chave);
    const q = novos.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  }

  function escolherModo(novo: Modo) {
    salvarModo(novo);
    mudarEndereco("modo", novo === "grade" ? null : novo);
  }

  const visiveis = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    const porNome = (a: MembroPublico, b: MembroPublico) =>
      nomeExibicao(a).localeCompare(nomeExibicao(b), "pt-BR");
    const comparar: Record<Ordem, (a: MembroPublico, b: MembroPublico) => number> = {
      nome: porNome,
      // Sem número vai para o fim.
      numero: (a, b) =>
        (a.numero_camisa ?? Infinity) - (b.numero_camisa ?? Infinity) || porNome(a, b),
      posicao: (a, b) => ordemPosicao(a.posicao) - ordemPosicao(b.posicao) || porNome(a, b),
    };
    return membros
      .filter((m) => {
        if (aba === "inativos") return !m.ativo;
        if (!m.ativo) return false;
        return aba === "jogadores" ? m.eh_jogador : m.eh_diretor;
      })
      .filter(
        (m) =>
          !termo ||
          normalizarTexto(m.nome).includes(termo) ||
          normalizarTexto(m.apelido ?? "").includes(termo),
      )
      .sort(comparar[aba === "diretoria" ? "nome" : ordem]);
  }, [membros, aba, busca, ordem]);

  // Ordem por posição: separa em grupos (Goleiros, Zagueiros...).
  const grupos = useMemo(() => {
    if (ordem !== "posicao" || aba === "diretoria") return [{ titulo: null, membros: visiveis }];
    const mapa = new Map<string, MembroPublico[]>();
    for (const m of visiveis) {
      const titulo = m.posicao ? `${ROTULO_POSICAO[m.posicao]}s` : "Sem posição";
      mapa.set(titulo, [...(mapa.get(titulo) ?? []), m]);
    }
    return [...mapa].map(([titulo, membros]) => ({ titulo, membros }));
  }, [visiveis, ordem, aba]);

  // Coluna do número só se alguém tiver número; posição repetida some
  // quando a lista já está separada por posição.
  const comNumero = aba !== "diretoria" && visiveis.some((m) => m.numero_camisa !== null);
  const porPosicao = ordem === "posicao" && aba !== "diretoria";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Tabs value={aba} onValueChange={(v) => setAba(v as Aba)}>
            <TabsList className="h-10 w-full rounded-full sm:w-fit">
              <TabsTrigger value="jogadores" className="rounded-full px-4">
                Jogadores
              </TabsTrigger>
              <TabsTrigger value="diretoria" className="rounded-full px-4">
                Diretoria
              </TabsTrigger>
              {/* Aba de inativos: só para a diretoria logada. */}
              <Suspense>
                <AbaInativos />
              </Suspense>
            </TabsList>
          </Tabs>

          <div className="relative sm:ml-auto sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar por nome ou apelido"
              aria-label="Buscar no elenco"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="h-10 rounded-full bg-card pl-10"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {aba !== "diretoria" && (
            <div className="w-40">
              <Filtro
                rotulo="Ordenar por"
                valor={ordem === "nome" ? "" : ordem}
                onChange={(v) => mudarEndereco("ordem", v || null)}
              >
                {ORDENS.map((o) => (
                  <option key={o.valor} value={o.valor === "nome" ? "" : o.valor}>
                    Por {o.rotulo.toLowerCase()}
                  </option>
                ))}
              </Filtro>
            </div>
          )}
          <div
            role="radiogroup"
            aria-label="Modo de exibição"
            className="ml-auto flex rounded-full bg-muted p-[3px]"
          >
            {(
              [
                { valor: "grade", rotulo: "Grade", icone: LayoutGrid },
                { valor: "lista", rotulo: "Lista", icone: List },
              ] as const
            ).map(({ valor, rotulo, icone: Icone }) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={modo === valor}
                aria-label={rotulo}
                title={rotulo}
                onClick={() => escolherModo(valor)}
                className={cn(
                  "grid h-[34px] w-10 place-items-center rounded-full transition-colors",
                  modo === valor
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icone className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {visiveis.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          <UserX className="size-4 shrink-0" />
          {busca ? "Ninguém encontrado com essa busca." : "Ninguém por aqui ainda."}
        </p>
      ) : (
        grupos.map((g) => (
          <section key={g.titulo ?? "todos"} className="flex flex-col gap-3">
            {g.titulo && (
              <h2 className="flex items-baseline justify-between text-[15px] font-semibold tracking-tight">
                {g.titulo}
                <span className="text-sm font-normal text-muted-foreground tabular-nums">
                  {g.membros.length}
                </span>
              </h2>
            )}
            {modo === "grade" ? (
              <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
                {g.membros.map((m) => (
                  <li key={m.id}>
                    <CardMembro membro={m} aba={aba} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="flex flex-col divide-y">
                {g.membros.map((m) => (
                  <li key={m.id}>
                    <LinhaMembro
                      membro={m}
                      aba={aba}
                      comNumero={comNumero}
                      comDetalhe={!porPosicao}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}

function AbaInativos() {
  const { ehDiretoria } = permissoes(useSessao());
  if (!ehDiretoria) return null;
  return (
    <TabsTrigger value="inativos" className="rounded-full px-4">
      Inativos
    </TabsTrigger>
  );
}

/** Na aba Diretoria mostra o cargo; nas outras, a posição. */
function detalheMembro(m: MembroPublico, aba: Aba) {
  if (aba === "diretoria") return m.cargo_diretoria || "Diretoria";
  if (m.posicao) return ROTULO_POSICAO[m.posicao];
  if (m.eh_diretor) return m.cargo_diretoria || "Diretoria";
  return null;
}

function CardMembro({ membro: m, aba }: { membro: MembroPublico; aba: Aba }) {
  const nome = nomeExibicao(m);
  const detalhe = detalheMembro(m, aba);
  const numero = aba !== "diretoria" ? m.numero_camisa : null;

  return (
    <Link
      href={`/elenco/${m.id}`}
      className="group flex flex-col gap-2.5 rounded-2xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <FotoMembro
        url={m.foto_url}
        nome={nome}
        sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
        className={cn(
          "rounded-2xl transition-transform duration-300 group-hover:scale-[1.015]",
          !m.ativo && "grayscale",
        )}
      />
      <div className="flex items-start gap-2 px-0.5">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{nome}</span>
          {detalhe && <span className="truncate text-xs text-muted-foreground">{detalhe}</span>}
        </div>
        {numero !== null && (
          <span className="font-numero shrink-0 text-2xl text-muted-foreground">{numero}</span>
        )}
      </div>
    </Link>
  );
}

function LinhaMembro({
  membro: m,
  aba,
  comNumero,
  comDetalhe,
}: {
  membro: MembroPublico;
  aba: Aba;
  comNumero: boolean;
  comDetalhe: boolean;
}) {
  const nome = nomeExibicao(m);
  const detalhe = comDetalhe ? detalheMembro(m, aba) : null;

  return (
    <Link
      href={`/elenco/${m.id}`}
      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60"
    >
      {comNumero && (
        <span className="font-numero w-8 shrink-0 text-center text-xl text-muted-foreground">
          {m.numero_camisa ?? ""}
        </span>
      )}
      <FotoMembro
        url={m.foto_url}
        nome={nome}
        sizes="44px"
        className={cn("size-11 shrink-0 rounded-full", !m.ativo && "grayscale")}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{nome}</span>
        {m.apelido && m.apelido !== m.nome && (
          <span className="truncate text-xs text-muted-foreground">{m.nome}</span>
        )}
      </div>
      {detalhe && <span className="shrink-0 text-sm text-muted-foreground">{detalhe}</span>}
    </Link>
  );
}
