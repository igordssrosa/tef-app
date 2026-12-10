import "server-only";
import { getSessao } from "@/lib/sessao";
import type { Formato, Relatorio } from "./modelo";
import { gerarExcel } from "./excel";
import { gerarPdf } from "./pdf";

const TIPO_ARQUIVO: Record<Formato, string> = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

/**
 * Gera o arquivo e devolve como download.
 * "private, no-store": nenhum cache guarda o arquivo (o financeiro é
 * pessoal de quem está logado, e os públicos mudam a cada gol lançado).
 */
export async function responderArquivo(rel: Relatorio, formato: Formato): Promise<Response> {
  const corpo = formato === "pdf" ? await gerarPdf(rel) : await gerarExcel(rel);
  const nome = `${rel.arquivo}.${formato}`;
  return new Response(new Uint8Array(corpo), {
    headers: {
      "Content-Type": TIPO_ARQUIVO[formato],
      "Content-Disposition": `attachment; filename="${nome}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

/**
 * Relatórios privados: só para quem é da diretoria.
 * Diferente das páginas, aqui não redireciona para o login: devolve 401/403
 * (quem baixa é o botão "Baixar", que mostra a mensagem).
 * O RLS confere de novo no banco ao ler os dados.
 */
export async function exigirDiretoria(): Promise<Response | null> {
  const sessao = await getSessao();
  if (!sessao) return new Response("Entre na área da diretoria para baixar este relatório.", { status: 401 });
  if (!sessao.papel) return new Response("Sem acesso a este relatório.", { status: 403 });
  return null;
}

/** Erro inesperado ao montar o relatório (detalhe só no log do servidor). */
export function erroRelatorio(onde: string, erro: unknown): Response {
  console.error(`[relatorios] erro em ${onde}:`, erro);
  return new Response("Não foi possível gerar o relatório. Tente de novo.", { status: 500 });
}
