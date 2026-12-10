import Link from "next/link";
import { horario } from "@/lib/datas";
import {
  ROTULO_STATUS_JOGO,
  ROTULO_TIPO_JOGO,
  type JogoPublico,
} from "@/lib/jogos/tipos";
import { EscudoTime } from "@/components/escudo";
import { BadgeResultado } from "./badge-resultado";

function partesData(data: string) {
  const d = new Date(`${data}T12:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString("pt-BR", { timeZone: "UTC", ...o }).replace(".", "");
  return { dia: fmt({ day: "2-digit" }), mes: fmt({ month: "short" }) };
}

/**
 * Uma linha da lista de jogos (link para o detalhe): data, escudo e nome
 * do adversário, placar à direita. Sem caixa: as linhas se separam por
 * divisórias na lista.
 */
export function CartaoJogo({ jogo }: { jogo: JogoPublico }) {
  const { dia, mes } = partesData(jogo.data);
  const contexto =
    jogo.tipo === "oficial"
      ? [jogo.competicao_nome, jogo.fase].filter(Boolean).join(" · ")
      : ROTULO_TIPO_JOGO.amistoso;
  const detalhe =
    jogo.status === "agendado"
      ? [contexto, horario(jogo.horario), jogo.local].filter(Boolean).join(" · ")
      : contexto;
  const teveDisputa = jogo.penaltis_pro !== null && jogo.penaltis_contra !== null;
  const wo = jogo.status === "wo_vitoria" || jogo.status === "wo_derrota";

  return (
    <Link
      href={`/jogos/${jogo.id}`}
      className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted/60"
    >
      <div className="flex w-9 shrink-0 flex-col items-center leading-none">
        <span className="font-numero text-[1.375rem]">{dia}</span>
        <span className="mt-1 text-[11px] text-muted-foreground">{mes}</span>
      </div>

      <EscudoTime url={jogo.adversario_escudo_url} nome={jogo.adversario_nome} className="size-9 text-[10px]" />

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{jogo.adversario_nome}</span>
        <span className="truncate text-xs text-muted-foreground">{detalhe}</span>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {jogo.status === "realizado" && (
          <span className="flex flex-col items-end leading-none">
            <span className="font-numero text-2xl">
              {jogo.gols_pro}
              <span className="mx-1 text-muted-foreground">–</span>
              {jogo.gols_contra}
            </span>
            {teveDisputa && (
              <span className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                pên. {jogo.penaltis_pro}–{jogo.penaltis_contra}
              </span>
            )}
          </span>
        )}
        {wo && <span className="text-xs font-medium text-muted-foreground">W.O.</span>}
        {jogo.status === "cancelado" && (
          <span className="text-xs text-muted-foreground line-through">
            {ROTULO_STATUS_JOGO.cancelado}
          </span>
        )}
        {jogo.resultado && <BadgeResultado resultado={jogo.resultado} />}
      </div>
    </Link>
  );
}
