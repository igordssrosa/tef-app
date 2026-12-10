import Link from "next/link";
import { MapPin } from "lucide-react";
import { horario } from "@/lib/datas";
import {
  ROTULO_STATUS_JOGO,
  ROTULO_TIPO_JOGO,
  type JogoPublico,
} from "@/lib/jogos/tipos";
import { Badge } from "@/components/ui/badge";
import { BadgeResultado } from "./badge-resultado";

function partesData(data: string) {
  const d = new Date(`${data}T12:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString("pt-BR", { timeZone: "UTC", ...o }).replace(".", "");
  return { dia: fmt({ day: "2-digit" }), mes: fmt({ month: "short" }), semana: fmt({ weekday: "short" }) };
}

/** Uma linha da lista de jogos (link para o detalhe). */
export function CartaoJogo({ jogo }: { jogo: JogoPublico }) {
  const { dia, mes, semana } = partesData(jogo.data);
  const contexto =
    jogo.tipo === "oficial"
      ? [jogo.competicao_nome, jogo.fase].filter(Boolean).join(" · ")
      : ROTULO_TIPO_JOGO.amistoso;
  const teveDisputa = jogo.penaltis_pro !== null && jogo.penaltis_contra !== null;

  return (
    <Link
      href={`/jogos/${jogo.id}`}
      className="flex items-center gap-3 rounded-2xl border bg-card p-3 transition-colors hover:bg-muted/50"
    >
      <div className="flex w-12 shrink-0 flex-col items-center leading-tight">
        <span className="text-[11px] text-muted-foreground uppercase">{semana}</span>
        <span className="font-placar text-3xl">{dia}</span>
        <span className="text-[11px] text-muted-foreground uppercase">{mes}</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-semibold">TEF x {jogo.adversario_nome}</span>
        <span className="truncate text-xs text-muted-foreground">{contexto}</span>
        {jogo.status === "agendado" && (jogo.horario || jogo.local) && (
          <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="size-3 shrink-0" />
            {[horario(jogo.horario), jogo.local].filter(Boolean).join(" · ")}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {jogo.status === "realizado" && (
          <span className="flex flex-col items-end leading-tight">
            <span className="font-placar text-3xl">
              {jogo.gols_pro}
              <span className="mx-1 text-xl text-muted-foreground">x</span>
              {jogo.gols_contra}
            </span>
            {teveDisputa && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                pên. {jogo.penaltis_pro} x {jogo.penaltis_contra}
              </span>
            )}
          </span>
        )}
        {(jogo.status === "wo_vitoria" || jogo.status === "wo_derrota") && (
          <span className="text-xs font-semibold text-muted-foreground">W.O.</span>
        )}
        {jogo.status === "cancelado" && (
          <Badge variant="outline">{ROTULO_STATUS_JOGO.cancelado}</Badge>
        )}
        {jogo.resultado && <BadgeResultado resultado={jogo.resultado} />}
      </div>
    </Link>
  );
}
