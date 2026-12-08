import type { NextConfig } from "next";

// Fotos do elenco e escudos vêm do Storage público do Supabase.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  cacheComponents: true,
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
