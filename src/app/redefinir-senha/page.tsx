import type { Metadata } from "next";
import { CartaoAuth } from "@/components/cartao-auth";
import { FormRedefinirSenha } from "./form-redefinir-senha";

export const metadata: Metadata = { title: "Nova senha" };

// Rota privada: o proxy exige login (a pessoa chega aqui logada pelo link
// do e-mail) e a Server Action confere a sessão de novo.
export default function PaginaRedefinirSenha() {
  return (
    <CartaoAuth titulo="Criar nova senha" descricao="Use pelo menos 8 caracteres.">
      <FormRedefinirSenha />
    </CartaoAuth>
  );
}
