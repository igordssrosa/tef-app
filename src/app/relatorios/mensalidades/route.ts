import type { NextRequest } from "next/server";
import { listarMensalidadesDoMes } from "@/lib/financeiro/dados";
import { lerMes, visivelNoFinanceiro } from "@/lib/financeiro/tipos";
import { lerFormato } from "@/lib/relatorios/modelo";
import { relatorioMensalidades } from "@/lib/relatorios/montar";
import { erroRelatorio, exigirDiretoria, responderArquivo } from "@/lib/relatorios/resposta";

/**
 * Mensalidades do mês (só diretoria).
 * /relatorios/mensalidades?mes=2026-12&formato=pdf|xlsx
 */
export async function GET(request: NextRequest) {
  const negado = await exigirDiretoria();
  if (negado) return negado;

  const sp = request.nextUrl.searchParams;
  const mes = lerMes(sp.get("mes"));
  try {
    // Lido com a sessão: o RLS só entrega para a diretoria.
    // Mesma regra da tela: inativo só aparece se já pagou.
    const itens = (await listarMensalidadesDoMes(mes)).filter(visivelNoFinanceiro);
    return await responderArquivo(relatorioMensalidades(mes, itens), lerFormato(sp.get("formato")));
  } catch (erro) {
    return erroRelatorio("mensalidades", erro);
  }
}
