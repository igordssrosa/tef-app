"use client";

import { useSearchParams } from "next/navigation";
import { BotaoRelatorio } from "./botao-relatorio";

/**
 * Botão "Baixar" que leva junto os filtros do endereço
 * (ex.: /jogos?temporada=2026 → /relatorios/jogos?temporada=2026).
 * Usa useSearchParams: fica dentro de <Suspense>.
 */
export function BaixarComFiltros({
  rotulo,
  caminho,
  filtros,
}: {
  rotulo: string;
  caminho: string;
  /** Quais parâmetros do endereço repassar. */
  filtros: string[];
}) {
  const params = useSearchParams();
  const repassar = new URLSearchParams();
  for (const chave of filtros) {
    const valor = params.get(chave);
    if (valor) repassar.set(chave, valor);
  }
  const busca = repassar.toString();
  return <BotaoRelatorio opcoes={[{ rotulo, caminho: busca ? `${caminho}?${busca}` : caminho }]} />;
}
