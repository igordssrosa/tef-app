import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Jogos" };

export default function Pagina() {
  return <EmConstrucao titulo="Jogos" fase={3} />;
}
