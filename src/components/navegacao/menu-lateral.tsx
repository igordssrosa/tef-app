"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { Escudo, NomeClube } from "@/components/escudo";
import { ITENS_PRINCIPAIS, ITENS_SECUNDARIOS, estaAtivo, type ItemNav } from "./itens";
import { BlocoConta, ItensPrivados, LinkAreaDiretoria } from "./itens-sessao";
import { SeletorTema } from "./seletor-tema";

/** Menu lateral fixo (só no desktop, a partir de md). */
export function MenuLateral() {
  // Em rotas com parte variável (ex.: /elenco/[id]) o endereço só é
  // conhecido na hora da visita: o menu sai primeiro sem destaque e o
  // item ativo aparece logo em seguida.
  return (
    <Suspense fallback={<MenuLateralBase pathname="" />}>
      <MenuLateralComRota />
    </Suspense>
  );
}

function MenuLateralComRota() {
  return <MenuLateralBase pathname={usePathname()} />;
}

function MenuLateralBase({ pathname }: { pathname: string }) {

  const renderItem = (item: ItemNav) => {
    const ativo = estaAtivo(pathname, item.href);
    const Icone = item.icone;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={ativo ? "page" : undefined}
        className={cn(
          // Marcador azul à esquerda no item ativo (como a faixa de capitão).
          "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
          "before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-sidebar-primary before:opacity-0",
          ativo
            ? "bg-sidebar-accent text-sidebar-foreground before:opacity-100"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
        )}
      >
        <Icone className="size-4" />
        {item.rotulo}
      </Link>
    );
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
      <Link href="/" className="flex items-center gap-3 px-5 pt-6 pb-7">
        <Escudo className="size-11" />
        <span className="leading-tight">
          <span className="font-placar block text-xl">
            <NomeClube />
          </span>
          <span className="block text-xs opacity-70">Central da Diretoria</span>
        </span>
      </Link>

      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Menu principal">
        {ITENS_PRINCIPAIS.map(renderItem)}
        {ITENS_SECUNDARIOS.map(renderItem)}
        <Suspense fallback={null}>
          <ItensPrivados renderItem={renderItem} />
        </Suspense>
      </nav>

      <div className="flex flex-col gap-3 border-t border-sidebar-border px-3 py-3">
        <SeletorTema
          className="px-0"
          classeAtivo="bg-sidebar-primary text-sidebar-primary-foreground"
        />
        <Suspense fallback={<LinkAreaDiretoria />}>
          <BlocoConta />
        </Suspense>
      </div>
    </aside>
  );
}
