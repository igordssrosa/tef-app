"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "cn";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ITENS_PRINCIPAIS, ITENS_SECUNDARIOS, estaAtivo, type ItemNav } from "./itens";
import { BlocoConta, ItensPrivados, LinkAreaDiretoria } from "./itens-sessao";
import { SeletorTema } from "./seletor-tema";

/** Barra de navegação inferior (só no celular, abaixo de md). */
export function NavInferior() {
  // Em rotas com parte variável (ex.: /elenco/[id]) o endereço só é
  // conhecido na hora da visita: o menu sai primeiro sem destaque e o
  // item ativo aparece logo em seguida.
  return (
    <Suspense fallback={<NavInferiorBase pathname="" />}>
      <NavInferiorComRota />
    </Suspense>
  );
}

function NavInferiorComRota() {
  return <NavInferiorBase pathname={usePathname()} />;
}

function NavInferiorBase({ pathname }: { pathname: string }) {
  const [maisAberto, setMaisAberto] = useState(false);

  // Rotas que ficam dentro de "Mais": o botão "Mais" aparece ativo nelas.
  const maisAtivo =
    !ITENS_PRINCIPAIS.some((item) => estaAtivo(pathname, item.href)) &&
    pathname !== "/login";

  const fechar = () => setMaisAberto(false);

  const renderItemMais = (item: ItemNav) => {
    const Icone = item.icone;
    const ativo = estaAtivo(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={fechar}
        aria-current={ativo ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-3 text-[15px]",
          ativo ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <Icone className={cn("size-5", ativo && "text-primary")} strokeWidth={ativo ? 2.25 : 1.75} />
        {item.rotulo}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 bg-background z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITENS_PRINCIPAIS.map((item) => {
          const ativo = estaAtivo(pathname, item.href);
          const Icone = item.icone;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                  ativo ? "font-semibold text-primary" : "text-muted-foreground",
                )}
              >
                {/* Item ativo: azul e com traço mais firme; o resto, discreto. */}
                <Icone className="size-[22px]" strokeWidth={ativo ? 2.25 : 1.6} />
                {item.rotulo}
              </Link>
            </li>
          );
        })}

        <li>
          <Sheet open={maisAberto} onOpenChange={setMaisAberto}>
            <SheetTrigger
              className={cn(
                "flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                maisAtivo ? "font-semibold text-primary" : "text-muted-foreground",
              )}
            >
              <Menu className="size-[22px]" strokeWidth={maisAtivo ? 2.25 : 1.6} />
              Mais
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl border-t-0 pb-[env(safe-area-inset-bottom)]">
              <SheetHeader>
                <SheetTitle>Mais</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-1 px-2">
                {ITENS_SECUNDARIOS.map(renderItemMais)}
                <Suspense fallback={null}>
                  <ItensPrivados renderItem={renderItemMais} />
                </Suspense>
              </div>
              <div className="flex flex-col gap-3 border-t px-2 py-3">
                <SeletorTema />
                <Suspense fallback={<LinkAreaDiretoria aoNavegar={fechar} />}>
                  <BlocoConta aoNavegar={fechar} />
                </Suspense>
              </div>
            </SheetContent>
          </Sheet>
        </li>
      </ul>
    </nav>
  );
}
