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
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          ativo
            ? "bg-sidebar-accent font-medium text-sidebar-foreground"
            : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
        )}
      >
        <Icone className={cn("size-4", ativo && "text-sidebar-primary")} strokeWidth={ativo ? 2.25 : 1.75} />
        {item.rotulo}
      </Link>
    );
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
      <Link href="/" className="flex items-center gap-3 px-5 pt-7 pb-8">
        <Escudo className="size-9 text-[11px]" />
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight">
            <NomeClube />
          </span>
          <span className="block text-xs text-muted-foreground">Central da Diretoria</span>
        </span>
      </Link>

      <nav className="flex flex-1 flex-col gap-0.5 px-3" aria-label="Menu principal">
        {ITENS_PRINCIPAIS.map(renderItem)}
        {ITENS_SECUNDARIOS.map(renderItem)}
        <Suspense fallback={null}>
          <ItensPrivados renderItem={renderItem} />
        </Suspense>
      </nav>

      <div className="flex flex-col gap-3 border-t border-sidebar-border px-3 py-4">
        <SeletorTema className="px-0" />
        <Suspense fallback={<LinkAreaDiretoria />}>
          <BlocoConta />
        </Suspense>
      </div>
    </aside>
  );
}
