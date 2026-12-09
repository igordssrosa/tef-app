import type { Metadata } from "next";
import { CartaoAuth } from "@/components/cartao-auth";
import { AceitarConvite } from "./aceitar-convite";

export const metadata: Metadata = { title: "Convite" };

/**
 * Destino do link do e-mail de convite.
 *
 * O Supabase devolve a sessão no "#" do endereço (#access_token=...).
 * Essa parte nunca chega ao servidor, então quem lê é o navegador
 * (AceitarConvite) e depois leva a pessoa para criar a senha.
 */
export default function PaginaConvite() {
  return (
    <CartaoAuth titulo="Bem-vindo à diretoria" descricao="Conferindo o seu convite...">
      <AceitarConvite />
    </CartaoAuth>
  );
}
