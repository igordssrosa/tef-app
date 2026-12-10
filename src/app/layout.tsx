import type { Metadata } from "next";
import Link from "next/link";
import { Inter_Tight } from "next/font/google";
import { getSessao } from "@/lib/sessao";
import { SessaoProvider } from "@/components/sessao-provider";
import { Escudo, NomeClube } from "@/components/escudo";
import { ClubeProvider } from "@/components/clube-provider";
import { lerClube } from "@/lib/clube/dados";
import { MenuLateral } from "@/components/navegacao/menu-lateral";
import { NavInferior } from "@/components/navegacao/nav-inferior";
import { SCRIPT_TEMA } from "@/lib/tema";
import "./globals.css";

/*
 * Inter Tight: uma família só, de peso variável. Textos em 400-600;
 * números em destaque em 300 ("font-numero", em globals.css).
 */
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    default: "TEF Futebol Clube",
    template: "%s | TEF Futebol Clube",
  },
  description:
    "Jogos, competições, elenco e estatísticas do TEF Futebol Clube.",
  // iPhone: ao "Adicionar à Tela de Início", abre em tela cheia como app.
  appleWebApp: { capable: true, title: "TEF FC", statusBarStyle: "default" },
};

// Sem `viewport.themeColor`: a cor da barra do celular depende do tema
// escolhido no aparelho, então quem cria a meta theme-color é o SCRIPT_TEMA.

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Começa a buscar a sessão sem esperar: quem precisa dela usa
  // useSessao() dentro de <Suspense>, e o resto da página não trava.
  const sessao = getSessao();
  // Nome e escudo do time: em cache, iguais para todos os visitantes.
  const clube = await lerClube();

  return (
    <html
      lang="pt-BR"
      className={`${interTight.variable} h-full antialiased`}
      // O script do tema muda a classe/estilo do <html> antes do React
      // carregar: avisa o React que essa diferença é esperada.
      suppressHydrationWarning
    >
      <head>
        {/* Aplica claro/escuro antes da primeira pintura (sem "piscar"). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full">
        <ClubeProvider clube={clube}>
          <SessaoProvider sessao={sessao}>
            <div className="flex min-h-dvh">
              <MenuLateral />
              <div className="flex min-w-0 flex-1 flex-col">
                {/* Cabeçalho só no celular (no desktop o menu lateral já mostra) */}
                <header className="vidro sticky top-0 z-30 flex h-14 items-center border-b px-4 md:hidden">
                  <Link href="/" className="flex items-center gap-2.5">
                    <Escudo className="size-7 text-[10px]" />
                    <span className="text-[15px] font-semibold tracking-tight">
                      <NomeClube />
                    </span>
                  </Link>
                </header>
                <main className="flex flex-1 flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
                  {children}
                </main>
              </div>
            </div>
            <NavInferior />
          </SessaoProvider>
        </ClubeProvider>
      </body>
    </html>
  );
}
