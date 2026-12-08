/**
 * Regras de rotas compartilhadas entre o proxy, as Server Actions e a navegação.
 */

/** Rotas que exigem login. O resto do site é público (só leitura). */
const PREFIXOS_PRIVADOS = ["/financeiro", "/configuracoes", "/redefinir-senha"];

/** Segmentos que indicam tela de criar/editar (ex.: /jogos/novo, /elenco/123/editar). */
const SEGMENTOS_PRIVADOS = ["novo", "editar"];

export function ehRotaPrivada(pathname: string): boolean {
  if (
    PREFIXOS_PRIVADOS.some(
      (prefixo) => pathname === prefixo || pathname.startsWith(`${prefixo}/`),
    )
  ) {
    return true;
  }
  return pathname
    .split("/")
    .some((segmento) => SEGMENTOS_PRIVADOS.includes(segmento));
}

/**
 * Só aceita caminhos internos ("/jogos"), nunca URLs de outro site
 * ("https://...", "//site.com"). Evita redirecionamento malicioso.
 */
export function destinoSeguro(next: unknown, padrao = "/"): string {
  if (
    typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
  ) {
    return next;
  }
  return padrao;
}
