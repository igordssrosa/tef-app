import Link from "next/link";
import { Goal } from "lucide-react";
import { detalheGol, ordenarGols, type Gol } from "@/lib/gols/tipos";

type Props = {
  gols: Gol[];
  /** id do membro → nome que aparece no site. */
  nomes: Record<string, string>;
};

/**
 * Quem fez os gols do TEF no jogo, agrupado por jogador:
 * "Fulano ×2 · 12', pênalti 40'". Serve para visitante e diretoria.
 */
export function ListaGols({ gols, nomes }: Props) {
  if (gols.length === 0) return null;

  // Agrupa por autor (o gol contra a favor vira um grupo à parte).
  const grupos = new Map<string, Gol[]>();
  for (const g of ordenarGols(gols)) {
    const chave = g.membro_id ?? "contra";
    grupos.set(chave, [...(grupos.get(chave) ?? []), g]);
  }
  // Quem fez mais gols primeiro; no empate, quem marcou antes.
  const ordenados = [...grupos.entries()].sort((a, b) => b[1].length - a[1].length);

  return (
    <ul className="flex flex-col gap-2 text-sm">
      {ordenados.map(([chave, doAutor]) => {
        const detalhes = doAutor.map(detalheGol).filter(Boolean).join(" · ");
        return (
          <li key={chave} className="flex items-start gap-2">
            <Goal className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              {chave === "contra" ? (
                <span className="font-medium">Gol contra (a favor do TEF)</span>
              ) : (
                <Link href={`/elenco/${chave}`} className="font-medium hover:underline">
                  {nomes[chave] ?? "Jogador removido"}
                </Link>
              )}
              {doAutor.length > 1 && (
                <span className="ml-1 font-semibold tabular-nums">×{doAutor.length}</span>
              )}
              {detalhes && <span className="ml-1.5 text-muted-foreground">{detalhes}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
