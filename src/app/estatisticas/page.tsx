import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Estatísticas" };

export default function Pagina() {
  return <EmConstrucao titulo="Estatísticas" fase={5} />;
}
