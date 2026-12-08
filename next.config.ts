import type { NextConfig } from "next";

// Fotos do elenco e escudos vêm do Storage público do Supabase.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

/*
 * Cabeçalhos de segurança enviados em todas as páginas:
 * - frame-ancestors / X-Frame-Options: nenhum outro site pode abrir o app
 *   dentro de um <iframe> (evita "clickjacking": botão escondido por cima).
 * - base-uri / form-action / object-src: bloqueiam truques de injeção.
 * - nosniff: o navegador não "adivinha" o tipo de um arquivo.
 * - Referrer-Policy: ao clicar num link externo, só vai o domínio, nunca
 *   o endereço completo (que pode ter ?code= de recuperação de senha).
 * - Permissions-Policy: o app não usa câmera, microfone nem localização.
 * - HSTS: o navegador só acessa por HTTPS.
 */
const cabecalhosSeguranca = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Não anuncia "X-Powered-By: Next.js" (menos pista para quem ataca).
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabecalhosSeguranca }];
  },
  // Só no `npm run dev`: deixa o celular na mesma rede Wi-Fi
  // (http://192.168.x.x:3000) carregar os scripts. Sem isso os botões
  // não funcionam no celular. Não afeta o site publicado.
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/**", supabaseUrl)]
      : [],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
