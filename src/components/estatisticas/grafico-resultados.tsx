"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Mes } from "@/lib/estatisticas/tipos";
import { ROTULO_RESULTADO, type Resultado } from "@/lib/jogos/tipos";

/*
 * Mesmas cores dos quadradinhos V/E/D (BadgeResultado): verde, cinza e
 * vermelho, lidas das variáveis do tema (mudam no modo escuro).
 * O cinza do empate é o "meio neutro" entre vitória e derrota.
 * Cor nunca é a única pista: legenda com texto e tooltip com os números.
 */
const CORES: Record<Resultado, string> = {
  V: "var(--vitoria)",
  E: "var(--empate)",
  D: "var(--derrota)",
};
const ORDEM: Resultado[] = ["V", "E", "D"];

/** Barras empilhadas: quantas vitórias, empates e derrotas em cada mês. */
export function GraficoResultados({ meses }: { meses: Mes[] }) {
  const maximo = Math.max(...meses.map((m) => m.V + m.E + m.D));

  return (
    <figure className="flex flex-col gap-2 rounded-xl border bg-card p-3">
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {ORDEM.map((r) => (
          <span key={r} className="flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-sm" style={{ background: CORES[r] }} />
            {ROTULO_RESULTADO[r]}s
          </span>
        ))}
      </figcaption>

      {/* Largura mínima por mês: com muitos meses, rola para o lado. */}
      <div className="overflow-x-auto">
        <div style={{ minWidth: meses.length * 44 }}>
        <ResponsiveContainer width="100%" height={200}>
        <BarChart
          data={meses}
          margin={{ top: 8, right: 4, bottom: 0, left: -28 }}
          barCategoryGap="25%"
          accessibilityLayer
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="rotulo"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            allowDecimals={false}
            domain={[0, Math.max(maximo, 1)]}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.6 }}
            content={<Dica />}
          />
          {ORDEM.map((r) => (
            <Bar
              key={r}
              dataKey={r}
              name={`${ROTULO_RESULTADO[r]}s`}
              stackId="resultado"
              fill={CORES[r]}
              // Fresta branca entre os pedaços, cada um com o topo arredondado.
              stroke="var(--card)"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
        </ResponsiveContainer>
        </div>
      </div>
    </figure>
  );
}

type DicaProps = {
  active?: boolean;
  label?: string;
  payload?: { payload: Mes }[];
};

function Dica({ active, payload }: DicaProps) {
  const mes = payload?.[0]?.payload;
  if (!active || !mes) return null;
  const total = mes.V + mes.E + mes.D;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-semibold">
        {mes.rotulo} · {total} {total === 1 ? "jogo" : "jogos"}
      </p>
      {ORDEM.map((r) => (
        <p key={r} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-sm" style={{ background: CORES[r] }} />
          {ROTULO_RESULTADO[r]}s: <span className="font-semibold tabular-nums">{mes[r]}</span>
        </p>
      ))}
    </div>
  );
}
