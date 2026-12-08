import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { getSessao } from "@/lib/sessao";
import { SessaoProvider } from "@/components/sessao-provider";
import { Escudo } from "@/components/escudo";
import { MenuLateral } from "@/components/navegacao/menu-lateral";
import { NavInferior } from "@/components/navegacao/nav-inferior";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "TEF Futebol Clube",
    template: "%s | TEF Futebol Clube",
  },
  description:
    "Jogos, competições, elenco e estatísticas do TEF Futebol Clube.",
};

export const viewport: Viewport = {
  themeColor: "#1157af",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Começa a buscar a sessão sem esperar: quem precisa dela usa
  // useSessao() dentro de <Suspense>, e o resto da página não trava.
  const sessao = getSessao();

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <SessaoProvider sessao={sessao}>
          <div className="flex min-h-dvh">
            <MenuLateral />
            <div className="flex min-w-0 flex-1 flex-col">
              {/* Cabeçalho só no celular (no desktop o menu lateral já mostra) */}
              <header className="flex items-center gap-3 bg-sidebar px-4 py-3 text-sidebar-foreground md:hidden">
                <Link href="/" className="flex items-center gap-3">
                  <Escudo className="size-8 text-xs" />
                  <span className="font-bold">TEF Futebol Clube</span>
                </Link>
              </header>
              <main className="flex flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
                {children}
              </main>
            </div>
          </div>
          <NavInferior />
        </SessaoProvider>
      </body>
    </html>
  );
}
