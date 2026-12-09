/**
 * Chama uma Server Action e transforma falha de rede em mensagem amigável
 * (sem conexão, a action "estoura" em vez de devolver { erro }).
 */
export async function chamarAcao(
  acao: () => Promise<{ erro: string } | { ok: string }>,
): Promise<{ erro?: string; ok?: string }> {
  try {
    return await acao();
  } catch (e) {
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
    console.error("[configuracoes]", e);
    return { erro: "Sem conexão com o servidor. Confira a internet e tente de novo." };
  }
}
