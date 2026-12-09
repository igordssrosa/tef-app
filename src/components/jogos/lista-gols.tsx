import Link from "next/link";
import { Flame, Footprints, Goal, Shuffle } from "lucide-react";
import { ordenarGols, type Gol } from "@/lib/gols/tipos";
import { ROTULO_POSICAO, type Posicao } from "@/lib/membros/tipos";
import { FotoMembro } from "@/components/membros/foto-membro";
import { cn } from "@/lib/utils";

/** O que a tela precisa saber de quem marcou. */
export type AutorGol = {
  id: string;
  nome: string;
  foto_url: string | null;
  numero_camisa: number | null;
  posicao: Posicao | null;
};

type Props = {
  gols: Gol[];
  /** id do membro → dados do autor. */
  autores: Record<string, AutorGol>;
};

/**
 * Gols do TEF no jogo, como linha do tempo (pelo minuto), com foto,
 * número e o tipo do gol. Quem fez 2 ou mais ganha um destaque no topo.
 * Serve para visitante e diretoria.
 */
export function ListaGols({ gols, autores }: Props) {
  if (gols.length === 0) return null;
  const ordenados = ordenarGols(gols);
  const destaque = destaqueDoJogo(gols);

  return (
    <div className="flex flex-col gap-3">
      {destaque && autores[destaque.membroId] && (
        <Destaque autor={autores[destaque.membroId]} gols={destaque.gols} />
      )}

      <ol className="relative flex flex-col">
        {/* Linha vertical da "linha do tempo", atrás das bolinhas. */}
        <span aria-hidden className="absolute top-4 bottom-4 left-[3.25rem] w-px bg-border" />
        {ordenados.map((g, i) => (
          <LinhaGol
            key={g.id}
            gol={g}
            numero={i + 1}
            autor={g.membro_id ? autores[g.membro_id] : undefined}
            assistente={g.assistencia_id ? autores[g.assistencia_id] : undefined}
          />
        ))}
      </ol>
    </div>
  );
}

function LinhaGol({
  gol,
  numero,
  autor,
  assistente,
}: {
  gol: Gol;
  numero: number;
  autor?: AutorGol;
  assistente?: AutorGol;
}) {
  const contra = gol.membro_id === null;
  const nome = contra ? "Gol contra" : (autor?.nome ?? "Jogador removido");
  const sub = contra
    ? "Do adversário, a favor do TEF"
    : [
        autor?.numero_camisa != null ? `#${autor.numero_camisa}` : null,
        autor?.posicao ? ROTULO_POSICAO[autor.posicao] : null,
      ]
        .filter(Boolean)
        .join(" · ");

  return (
    <li className="flex items-center gap-3 py-2">
      {/* Minuto (ou o número do gol, se o minuto não foi informado). */}
      <span
        className={cn(
          "w-9 shrink-0 text-right text-sm font-bold tabular-nums",
          gol.minuto !== null ? "text-primary" : "text-muted-foreground",
        )}
        title={gol.minuto !== null ? `Aos ${gol.minuto} minutos` : `${numero}º gol`}
      >
        {gol.minuto !== null ? `${gol.minuto}'` : `${numero}º`}
      </span>

      <span className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-background">
        <Goal className="size-3.5" />
      </span>

      {contra ? (
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
          <Shuffle className="size-4" />
        </span>
      ) : (
        <FotoMembro url={autor?.foto_url ?? null} nome={nome} sizes="40px" className="size-10 shrink-0 rounded-full" />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {contra || !autor ? (
          <span className="truncate font-semibold">{nome}</span>
        ) : (
          <Link href={`/elenco/${autor.id}`} className="truncate font-semibold hover:underline">
            {nome}
          </Link>
        )}
        {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
        {gol.assistencia_id && (
          <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
            <Footprints className="size-3 shrink-0" />
            <span className="truncate">
              Assist.{" "}
              {assistente ? (
                <Link href={`/elenco/${assistente.id}`} className="font-medium hover:underline">
                  {assistente.nome}
                </Link>
              ) : (
                "jogador removido"
              )}
            </span>
          </span>
        )}
      </div>

      {gol.tipo === "penalti" && <Etiqueta>Pênalti</Etiqueta>}
      {gol.tipo === "falta" && <Etiqueta>Falta</Etiqueta>}
    </li>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return (
    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
      {children}
    </span>
  );
}

function Destaque({ autor, gols }: { autor: AutorGol; gols: number }) {
  const titulo = gols === 3 ? "Hat-trick!" : `${gols} gols no jogo`;
  return (
    <Link
      href={`/elenco/${autor.id}`}
      className="flex items-center gap-3 rounded-xl bg-sidebar p-3 text-sidebar-foreground transition-opacity hover:opacity-90"
    >
      <FotoMembro url={autor.foto_url} nome={autor.nome} sizes="56px" className="size-14 shrink-0 rounded-full bg-white ring-2 ring-white/30" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1 text-xs font-semibold tracking-wide text-sidebar-foreground/70 uppercase">
          <Flame className="size-3.5 text-amber-400" />
          Destaque do jogo
        </span>
        <span className="truncate text-lg font-bold">{autor.nome}</span>
        <span className="text-sm text-sidebar-foreground/80">{titulo}</span>
      </div>
      <span className="flex shrink-0 gap-0.5" aria-hidden>
        {Array.from({ length: Math.min(gols, 5) }, (_, i) => (
          <Goal key={i} className="size-4" />
        ))}
      </span>
    </Link>
  );
}

/** Quem fez mais gols no jogo (só se fez 2 ou mais e sozinho no topo). */
function destaqueDoJogo(gols: Gol[]) {
  const contagem = new Map<string, number>();
  for (const g of gols) {
    if (g.membro_id) contagem.set(g.membro_id, (contagem.get(g.membro_id) ?? 0) + 1);
  }
  const ranking = [...contagem.entries()].sort((a, b) => b[1] - a[1]);
  const [primeiro, segundo] = ranking;
  if (!primeiro || primeiro[1] < 2 || (segundo && segundo[1] === primeiro[1])) return null;
  return { membroId: primeiro[0], gols: primeiro[1] };
}

/**
 * Resumo curto para o placar: "Fulano 23', 40' (pên.)" por autor,
 * na ordem em que marcaram.
 */
export function resumoAutores(gols: Gol[], nomes: Record<string, string>) {
  const grupos = new Map<string, Gol[]>();
  for (const g of ordenarGols(gols)) {
    const chave = g.membro_id ?? "contra";
    grupos.set(chave, [...(grupos.get(chave) ?? []), g]);
  }
  return [...grupos.entries()].map(([chave, doAutor]) => {
    const minutos = doAutor
      .map((g) => (g.minuto !== null ? `${g.minuto}'` : ""))
      .filter(Boolean)
      .join(", ");
    const marcas = [
      doAutor.some((g) => g.tipo === "penalti") ? "pên." : null,
      doAutor.length > 1 && !minutos ? `×${doAutor.length}` : null,
    ]
      .filter(Boolean)
      .join(" ");
    return {
      chave,
      nome: chave === "contra" ? "Gol contra" : (nomes[chave] ?? "Jogador removido"),
      detalhe: [minutos, marcas && `(${marcas})`].filter(Boolean).join(" "),
    };
  });
}
