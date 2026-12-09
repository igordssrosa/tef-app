/*
 * Tema claro/escuro. A escolha é do APARELHO (fica no localStorage), não
 * da pessoa: por isso não vai para o banco. Quem nunca escolheu fica no
 * "automatico", que segue o tema do celular/computador.
 */

export type Tema = "claro" | "escuro" | "automatico";

export const TEMAS: readonly Tema[] = ["claro", "escuro", "automatico"];
export const TEMA_PADRAO: Tema = "automatico";
export const CHAVE_TEMA = "tema";

/** Cor da barra do navegador/celular: azul no claro, preto-azulado no escuro. */
const COR_BARRA = { claro: "#1157af", escuro: "#111b1e" } as const;

const CONSULTA_ESCURO = "(prefers-color-scheme: dark)";

/*
 * Script que roda no <head> ANTES da página aparecer: aplica a classe
 * "dark" já na primeira pintura (sem "piscar" branco) e cria a meta
 * theme-color. Também fica ouvindo a troca de tema do aparelho para o
 * modo automático. É texto puro porque roda antes do React carregar;
 * a função aplicarTema() abaixo faz a mesma conta depois.
 */
export const SCRIPT_TEMA = `(function(){
  function aplicar(){
    var t; try { t = localStorage.getItem(${JSON.stringify(CHAVE_TEMA)}); } catch (e) {}
    var escuro = t === "escuro" || (t !== "claro" && matchMedia(${JSON.stringify(CONSULTA_ESCURO)}).matches);
    var r = document.documentElement;
    r.classList.toggle("dark", escuro);
    r.style.colorScheme = escuro ? "dark" : "light";
    var m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
    m.content = escuro ? ${JSON.stringify(COR_BARRA.escuro)} : ${JSON.stringify(COR_BARRA.claro)};
  }
  aplicar();
  matchMedia(${JSON.stringify(CONSULTA_ESCURO)}).addEventListener("change", aplicar);
})();`;

function ehTema(valor: unknown): valor is Tema {
  return TEMAS.includes(valor as Tema);
}

/** Tema escolhido neste aparelho (ou o padrão, se nunca escolheu). */
export function lerTema(): Tema {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    return ehTema(salvo) ? salvo : TEMA_PADRAO;
  } catch {
    // Navegação privada em alguns celulares bloqueia o localStorage.
    return TEMA_PADRAO;
  }
}

/** Aplica o tema na página (classe "dark", controles nativos e barra do celular). */
export function aplicarTema(tema: Tema) {
  const escuro =
    tema === "escuro" || (tema === "automatico" && matchMedia(CONSULTA_ESCURO).matches);
  const raiz = document.documentElement;
  raiz.classList.toggle("dark", escuro);
  raiz.style.colorScheme = escuro ? "dark" : "light";

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = escuro ? COR_BARRA.escuro : COR_BARRA.claro;
}

/** Avisa os seletores abertos (nesta aba) que o tema mudou. */
const EVENTO_TEMA = "tef:tema";

export function salvarTema(tema: Tema) {
  try {
    if (tema === TEMA_PADRAO) localStorage.removeItem(CHAVE_TEMA);
    else localStorage.setItem(CHAVE_TEMA, tema);
  } catch {
    // Sem localStorage: o tema vale só até fechar a página.
  }
  aplicarTema(tema);
  window.dispatchEvent(new Event(EVENTO_TEMA));
}

/** Para useSyncExternalStore: muda nesta aba (evento) ou em outra aba (storage). */
export function assinarTema(aoMudar: () => void) {
  const naOutraAba = (e: StorageEvent) => {
    if (e.key !== CHAVE_TEMA && e.key !== null) return;
    aplicarTema(lerTema());
    aoMudar();
  };
  window.addEventListener(EVENTO_TEMA, aoMudar);
  window.addEventListener("storage", naOutraAba);
  return () => {
    window.removeEventListener(EVENTO_TEMA, aoMudar);
    window.removeEventListener("storage", naOutraAba);
  };
}
