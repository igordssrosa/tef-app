import type { Metadata } from "next";
import { EmConstrucao } from "@/components/em-construcao";

export const metadata: Metadata = { title: "Competições" };

export default function Pagina() {
  return <EmConstrucao titulo="Competições" fase={3} />;
}
