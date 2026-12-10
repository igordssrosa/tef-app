import type { NextRequest } from "next/server";
import { listarCompeticoes } from "@/lib/competicoes/dados";
import {
  listarArtilharia,
  listarAssistencias,
  listarEstatisticasTime,
} from "@/lib/estatisticas/dados";
import { filtrar, montarRanking, somarCampanha } from "@/lib/estatisticas/tipos";
import { lerFormato } from "@/lib/relatorios/modelo";
import { lerFiltros, relatorioArtilharia } from "@/lib/relatorios/montar";
import { erroRelatorio, responderArquivo } from "@/lib/relatorios/resposta";

/**
 * Artilharia e assistências (público).
 * /relatorios/artilharia?temporada=&tipo=&competicao=&formato=pdf|xlsx
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const filtros = lerFiltros(sp);
  try {
    const [linhas, artilharia, assistencias, competicoes] = await Promise.all([
      listarEstatisticasTime(),
      listarArtilharia(),
      listarAssistencias(),
      listarCompeticoes(),
    ]);
    return await responderArquivo(
      relatorioArtilharia(
        montarRanking(filtrar(artilharia, filtros)),
        montarRanking(filtrar(assistencias, filtros)),
        somarCampanha(filtrar(linhas, filtros)),
        filtros,
        competicoes,
      ),
      lerFormato(sp.get("formato")),
    );
  } catch (erro) {
    return erroRelatorio("artilharia", erro);
  }
}
