import type { NextRequest } from "next/server";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import { filtrarJogos } from "@/lib/jogos/tipos";
import { lerFormato } from "@/lib/relatorios/modelo";
import { lerFiltros, relatorioJogos } from "@/lib/relatorios/montar";
import { erroRelatorio, responderArquivo } from "@/lib/relatorios/resposta";

/**
 * Jogos e resultados (público: só dados que o visitante já vê).
 * /relatorios/jogos?temporada=&tipo=&competicao=&resultado=&formato=pdf|xlsx
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const filtros = lerFiltros(sp);
  try {
    const [jogos, competicoes] = await Promise.all([listarJogosPublicos(), listarCompeticoes()]);
    return await responderArquivo(
      relatorioJogos(filtrarJogos(jogos, filtros), filtros, competicoes),
      lerFormato(sp.get("formato")),
    );
  } catch (erro) {
    return erroRelatorio("jogos", erro);
  }
}
