import Link from "next/link";
import { listarMensalidadesDoMembro } from "@/lib/financeiro/dados";
import {
  ROTULO_FORMA,
  competenciaDoMes,
  formatarReais,
  mesAtual,
  rotuloMes,
  rotuloMesCurto,
} from "@/lib/financeiro/tipos";
import { dataNumerica } from "@/lib/datas";
import { BadgeSituacao } from "@/components/financeiro/badge-situacao";

/**
 * Situação do mês atual + histórico (últimos 12 meses). Só é renderizado
 * dentro de <SoDiretoria>, e o banco (RLS) só entrega para a diretoria.
 */
export async function MensalidadesMembro({ id, ehJogador }: { id: string; ehJogador: boolean }) {
  const historico = await listarMensalidadesDoMembro(id);
  if (historico.length === 0 && !ehJogador) return null;

  const atual = historico.find((m) => m.competencia === competenciaDoMes(mesAtual()));
  const devendo = historico.filter((m) => m.situacao === "pendente" || m.situacao === "atrasado");
  const totalDevendo = devendo.reduce((soma, m) => soma + m.valor, 0);

  return (
    <section id="mensalidades" className="flex scroll-mt-4 flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-muted-foreground">Mensalidades</h2>
        <Link href="/financeiro" className="text-xs font-medium text-primary hover:underline">
          Financeiro
        </Link>
      </div>

      {historico.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma mensalidade registrada ainda.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="first-letter:uppercase">{rotuloMes(mesAtual())}:</span>
            {atual ? (
              <BadgeSituacao situacao={atual.situacao} />
            ) : (
              <span className="text-muted-foreground">ainda não gerada</span>
            )}
            {devendo.length > 0 && (
              <span className="font-medium text-destructive">
                · deve {formatarReais(totalDevendo)} ({devendo.length}{" "}
                {devendo.length === 1 ? "mês" : "meses"})
              </span>
            )}
          </div>

          <ul className="flex flex-col divide-y text-sm">
            {historico.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2">
                <span className="w-14 shrink-0 font-medium tabular-nums">
                  {rotuloMesCurto(m.competencia)}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                  {m.situacao === "pago" && m.data_pagamento && m.forma_pagamento
                    ? `${ROTULO_FORMA[m.forma_pagamento]} em ${dataNumerica(m.data_pagamento)}`
                    : m.situacao === "isento"
                      ? "—"
                      : `vence ${dataNumerica(m.vencimento)}`}
                </span>
                <span className="shrink-0 tabular-nums">{formatarReais(m.valor)}</span>
                <BadgeSituacao situacao={m.situacao} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
