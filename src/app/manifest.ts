import type { MetadataRoute } from "next";

/*
 * Manifesto do app: é o que permite "Instalar app" / "Adicionar à tela
 * inicial" no celular. O app abre em tela cheia (sem a barra do navegador),
 * com as cores do TEF.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TEF Futebol Clube",
    short_name: "TEF FC",
    description: "Jogos, competições, elenco e estatísticas do TEF Futebol Clube.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafaf9",
    theme_color: "#fafaf9",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
