import type { NextRequest } from "next/server";
import { lerSaldo, listarCaixaNoPeriodo } from "@/lib/caixa/dados";
import { intervaloDoMes } from "@/lib/caixa/tipos";
import { dataNumerica } from "@/lib/datas";
import { lerMes } from "@/lib/financeiro/tipos";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import { lerFormato } from "@/lib/relatorios/modelo";
import { relatorioCaixa, type PeriodoCaixa } from "@/lib/relatorios/montar";
import { erroRelatorio, exigirDiretoria, responderArquivo } from "@/lib/relatorios/resposta";

/**
 * Caixa do mês ou do ano (só diretoria).
 * /relatorios/caixa?mes=2026-12  ou  /relatorios/caixa?ano=2026  (&formato=pdf|xlsx)
 */
export async function GET(request: NextRequest) {
  const negado = await exigirDiretoria();
  if (negado) return negado;

  const sp = request.nextUrl.searchParams;
  const ano = Number(sp.get("ano"));
  const periodo: PeriodoCaixa =
    Number.isInteger(ano) && ano >= 2000 && ano <= 2100 ? { ano } : { mes: lerMes(sp.get("mes")) };
  const [inicio, fim] =
    "ano" in periodo ? [`${periodo.ano}-01-01`, `${periodo.ano}-12-31`] : intervaloDoMes(periodo.mes);

  try {
    // Caixa e saldo lidos com a sessão (RLS); jogos são públicos (cache).
    const [itens, saldo, jogos] = await Promise.all([
      listarCaixaNoPeriodo(inicio, fim),
      lerSaldo(),
      listarJogosPublicos(),
    ]);
    const nomesJogos = new Map(jogos.map((j) => [j.id, `${dataNumerica(j.data)} · ${j.adversario_nome}`]));
    return await responderArquivo(
      relatorioCaixa(periodo, itens, saldo, nomesJogos),
      lerFormato(sp.get("formato")),
    );
  } catch (erro) {
    return erroRelatorio("caixa", erro);
  }
}
