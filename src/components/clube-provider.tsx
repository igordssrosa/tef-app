"use client";

import { createContext, use, type ReactNode } from "react";
import { NOME_PADRAO, type Clube } from "@/lib/clube/tipos";

const ClubeContext = createContext<Clube>({ nome: NOME_PADRAO, escudoUrl: null });

/** Nome e escudo do time para os Client Components (vem do layout, em cache). */
export function ClubeProvider({ clube, children }: { clube: Clube; children: ReactNode }) {
  return <ClubeContext value={clube}>{children}</ClubeContext>;
}

export function useClube(): Clube {
  return use(ClubeContext);
}
