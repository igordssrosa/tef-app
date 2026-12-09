"use client";

import { useOptimistic, useState, useTransition } from "react";
import { CircleCheck, CircleAlert, Minus, Plus, Shuffle } from "lucide-react";
import { adicionarGol, removerGol } from "@/app/jogos/gols-actions";
import {
  ROTULO_TIPO_GOL,
  TIPOS_GOL_JOGADOR,
  minutoGolSchema,
  type Gol,
  type TipoGol,
} from "@/lib/gols/tipos";
import { ROTULO_POSICAO } from "@/lib/membros/tipos";
import { FotoMembro } from "@/components/membros/foto-membro";
import { ListaGols, type AutorGol } from "@/components/jogos/lista-gols";
import { Mensagem } from "@/components/mensagem";
import { classeCampo, classeSelect } from "@/components/form/campos";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type JogadorSumula = AutorGol;

type Props = {
  jogoId: string;
  /** Placar do TEF: limite de gols que dá para lançar. */
  golsPro: number;
  gols: Gol[];
  jogadores: JogadorSumula[];
};

type Mudanca = { tipo: "adicionar"; gol: Gol } | { tipo: "remover"; id: string };

/** Autor escolhido no +1 ("" = gol contra a favor). */
type Alvo = { membroId: string; nome: string };

/** id provisório do gol enquanto o servidor não responde. */
const PROVISORIO = "provisorio-";

/**
 * Súmula da diretoria: +1 / −1 por jogador. A tela muda na hora
 * (useOptimistic) e o servidor confirma em seguida; se der erro, volta
 * ao que está no banco e mostra a mensagem.
 */
export function Sumula({ jogoId, golsPro, gols, jogadores }: Props) {
  const [golsNaTela, aplicar] = useOptimistic(gols, (atual: Gol[], m: Mudanca) =>
    m.tipo === "adicionar" ? [...atual, m.gol] : atual.filter((g) => g.id !== m.id),
  );
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const [alvo, setAlvo] = useState<Alvo | null>(null);

  const lancados = golsNaTela.length;
  const faltam = golsPro - lancados;
  const podeAdicionar = faltam > 0;

  const autores = Object.fromEntries(jogadores.map((j) => [j.id, j]));
  const golsDe = (membroId: string | null) =>
    golsNaTela.filter((g) => g.membro_id === membroId);
  /** Gols já confirmados pelo banco (só esses dá para tirar com −1). */
  const confirmadosDe = (membroId: string | null) =>
    golsDe(membroId).filter((g) => !g.id.startsWith(PROVISORIO));

  /** Falha de rede (comum à beira do campo): avisa em vez de quebrar a página. */
  function semConexao(e: unknown) {
    // Redirecionamento (ex.: sessão expirou → /login) é do Next: deixa passar.
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
    console.error("[sumula]", e);
    setErro("Sem conexão com o servidor. Confira a internet e tente de novo.");
  }

  function lancar(tipo: TipoGol, minuto: string, assistenciaId: string) {
    if (!alvo) return;
    const valores = {
      jogo_id: jogoId,
      membro_id: alvo.membroId,
      tipo,
      minuto,
      assistencia_id: assistenciaId,
    };
    setAlvo(null);
    setErro(undefined);
    iniciar(async () => {
      aplicar({
        tipo: "adicionar",
        gol: {
          id: `${PROVISORIO}${Date.now()}-${Math.random()}`,
          jogo_id: jogoId,
          membro_id: valores.membro_id || null,
          tipo,
          minuto: minuto ? Number(minuto) : null,
          assistencia_id: assistenciaId || null,
          created_at: new Date().toISOString(),
        },
      });
      try {
        const r = await adicionarGol(valores);
        if ("erro" in r) setErro(r.erro);
      } catch (e) {
        semConexao(e);
      }
    });
  }

  function remover(membroId: string | null) {
    // −1 tira o último gol lançado daquele autor (já confirmado pelo banco).
    const ultimo = confirmadosDe(membroId).at(-1);
    if (!ultimo) return;
    setErro(undefined);
    iniciar(async () => {
      aplicar({ tipo: "remover", id: ultimo.id });
      try {
        const r = await removerGol(ultimo.id);
        if (r?.erro) setErro(r.erro);
      } catch (e) {
        semConexao(e);
      }
    });
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Súmula de gols</h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {lancados} de {golsPro} {golsPro === 1 ? "gol lançado" : "gols lançados"}
        </span>
      </div>

      <AvisoGols golsPro={golsPro} faltam={faltam} />
      <Mensagem erro={erro} />

      {golsNaTela.length > 0 && (
        <div className="rounded-xl border p-4">
          <ListaGols gols={golsNaTela} autores={autores} />
        </div>
      )}

      {golsPro > 0 && (
        <ul className="flex flex-col divide-y rounded-xl border">
          {jogadores.map((j) => (
            <LinhaAutor
              key={j.id}
              nome={j.nome}
              detalhe={[
                j.numero_camisa !== null ? `#${j.numero_camisa}` : null,
                j.posicao ? ROTULO_POSICAO[j.posicao] : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              icone={
                <FotoMembro url={j.foto_url} nome={j.nome} sizes="40px" className="size-10 rounded-full" />
              }
              quantidade={golsDe(j.id).length}
              podeRemover={confirmadosDe(j.id).length > 0}
              podeAdicionar={podeAdicionar}
              onMais={() => setAlvo({ membroId: j.id, nome: j.nome })}
              onMenos={() => remover(j.id)}
            />
          ))}
          <LinhaAutor
            nome="Gol contra a favor"
            detalhe="Gol contra do adversário"
            icone={
              <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                <Shuffle className="size-4" />
              </span>
            }
            quantidade={golsDe(null).length}
            podeRemover={confirmadosDe(null).length > 0}
            podeAdicionar={podeAdicionar}
            onMais={() => setAlvo({ membroId: "", nome: "Gol contra a favor" })}
            onMenos={() => remover(null)}
          />
        </ul>
      )}

      <JanelaGol
        alvo={alvo}
        jogadores={jogadores}
        onFechar={() => setAlvo(null)}
        onLancar={lancar}
      />
    </section>
  );
}

function AvisoGols({ golsPro, faltam }: { golsPro: number; faltam: number }) {
  if (golsPro === 0) {
    return (
      <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
        O TEF não marcou neste jogo. Se o placar estiver errado, edite o jogo.
      </p>
    );
  }
  if (faltam > 0) {
    return (
      <p className="flex items-start gap-2 rounded-lg bg-aviso/10 p-3 text-sm text-aviso">
        <CircleAlert className="mt-0.5 size-4 shrink-0" />
        {faltam === 1 ? "Falta 1 gol sem autor." : `Faltam ${faltam} gols sem autor.`}
      </p>
    );
  }
  return (
    <p className="flex items-start gap-2 rounded-lg bg-sucesso/10 p-3 text-sm text-sucesso">
      <CircleCheck className="mt-0.5 size-4 shrink-0" />
      Todos os gols do TEF têm autor.
    </p>
  );
}

function LinhaAutor({
  nome,
  detalhe,
  icone,
  quantidade,
  podeAdicionar,
  podeRemover,
  onMais,
  onMenos,
}: {
  nome: string;
  detalhe: string;
  icone: React.ReactNode;
  quantidade: number;
  podeAdicionar: boolean;
  podeRemover: boolean;
  onMais: () => void;
  onMenos: () => void;
}) {
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <div className="shrink-0">{icone}</div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{nome}</span>
        {detalhe && <span className="truncate text-xs text-muted-foreground">{detalhe}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Botões de 44px: confortáveis para o dedo à beira do campo. */}
        <Button
          variant="outline"
          className="size-11"
          aria-label={`Tirar um gol de ${nome}`}
          disabled={!podeRemover}
          onClick={onMenos}
        >
          <Minus />
        </Button>
        <span
          className={cn(
            "w-6 text-center text-lg font-bold tabular-nums",
            quantidade === 0 && "text-muted-foreground/50",
          )}
        >
          {quantidade}
        </span>
        <Button
          className="size-11"
          aria-label={`Lançar gol de ${nome}`}
          disabled={!podeAdicionar}
          onClick={onMais}
        >
          <Plus />
        </Button>
      </div>
    </li>
  );
}

type Lancar = (tipo: TipoGol, minuto: string, assistenciaId: string) => void;

/** Janela do +1: tipo do gol, minuto e assistência (opcionais). */
function JanelaGol({
  alvo,
  jogadores,
  onFechar,
  onLancar,
}: {
  alvo: Alvo | null;
  jogadores: JogadorSumula[];
  onFechar: () => void;
  onLancar: Lancar;
}) {
  return (
    <Dialog open={alvo !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent>
        {/* key: cada gol começa com o formulário limpo. */}
        {alvo && (
          <FormGol
            key={alvo.membroId + alvo.nome}
            alvo={alvo}
            jogadores={jogadores}
            onLancar={onLancar}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FormGol({
  alvo,
  jogadores,
  onLancar,
}: {
  alvo: Alvo;
  jogadores: JogadorSumula[];
  onLancar: Lancar;
}) {
  const contra = alvo.membroId === "";
  const [tipo, setTipo] = useState<TipoGol>(contra ? "contra_a_favor" : "normal");
  const [minuto, setMinuto] = useState("");
  const [assistencia, setAssistencia] = useState("");
  const [erro, setErro] = useState<string>();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    // Mesma validação do servidor (só o minuto pode estar errado aqui).
    const lido = minutoGolSchema.safeParse(minuto);
    if (!lido.success) return setErro(lido.error.issues[0].message);
    // Assistência só vale em gol normal (o banco também confere).
    onLancar(tipo, lido.data, tipo === "normal" ? assistencia : "");
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{contra ? "Gol contra a favor do TEF" : `Gol de ${alvo.nome}`}</DialogTitle>
        <DialogDescription>
          {contra ? "Gol contra do adversário: conta pro TEF, sem autor." : "Os detalhes são opcionais."}
        </DialogDescription>
      </DialogHeader>

      {!contra && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">Tipo</span>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tipo do gol">
            {TIPOS_GOL_JOGADOR.map((t) => (
              <Button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                variant={tipo === t ? "default" : "outline"}
                className={classeCampo}
                onClick={() => setTipo(t)}
              >
                {ROTULO_TIPO_GOL[t]}
              </Button>
            ))}
          </div>
        </div>
      )}

      {tipo === "normal" && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="assistencia-gol">Assistência (opcional)</Label>
          <select
            id="assistencia-gol"
            className={classeSelect}
            value={assistencia}
            onChange={(e) => setAssistencia(e.target.value)}
          >
            <option value="">Sem assistência</option>
            {jogadores
              .filter((j) => j.id !== alvo.membroId)
              .map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nome}
                  {j.numero_camisa !== null ? ` (#${j.numero_camisa})` : ""}
                </option>
              ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="minuto-gol">Minuto (opcional)</Label>
        <Input
          id="minuto-gol"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          placeholder="Ex.: 23"
          className={classeCampo}
          value={minuto}
          onChange={(e) => {
            setMinuto(e.target.value.replace(/\D/g, ""));
            setErro(undefined);
          }}
          aria-invalid={!!erro}
        />
        {erro && <p className="text-sm text-destructive">{erro}</p>}
      </div>

      <Button type="submit" className="h-12 text-base">
        <Plus />
        Lançar gol
      </Button>
    </form>
  );
}
