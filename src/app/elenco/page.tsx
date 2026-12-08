import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Elenco" };

export default function Pagina() {
  return <EmConstrucao titulo="Elenco" fase={2} />;
}
