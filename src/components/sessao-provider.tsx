"use client";

import { createContext, use, type ReactNode } from "react";
import type { Papel, Sessao } from "@/lib/sessao";

const SessaoContext = createContext<Promise<Sessao | null> | null>(null);

/**
 * Recebe do servidor a promessa da sessão (sem esperar por ela) e a
 * disponibiliza para os Client Components via useSessao().
 */
export function SessaoProvider({
  sessao,
  children,
}: {
  sessao: Promise<Sessao | null>;
  children: ReactNode;
}) {
  return <SessaoContext value={sessao}>{children}</SessaoContext>;
}

/**
 * Sessão atual nos Client Components (null = visitante).
 * Suspende até a sessão chegar: use dentro de <Suspense>.
 */
export function useSessao(): Sessao | null {
  const promessa = use(SessaoContext);
  if (!promessa) {
    throw new Error("useSessao precisa estar dentro de <SessaoProvider>.");
  }
  return use(promessa);
}

/** Atalhos de permissão para mostrar/esconder botões. */
export function permissoes(sessao: Sessao | null) {
  const papel: Papel | null = sessao?.papel ?? null;
  return {
    ehDiretoria: papel !== null,
    ehAdmin: papel === "admin",
    podeEditarFinanceiro: papel === "admin" || papel === "tesoureiro",
  };
}
