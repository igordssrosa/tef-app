import type { Metadata } from "next";
import { CartaoAuth } from "@/components/cartao-auth";
import { FormEsqueciSenha } from "./form-esqueci-senha";

export const metadata: Metadata = { title: "Esqueci minha senha" };

export default function PaginaEsqueciSenha() {
  return (
    <CartaoAuth
      titulo="Esqueci minha senha"
      descricao="Informe seu e-mail e enviaremos um link para criar uma nova senha."
    >
      <FormEsqueciSenha />
    </CartaoAuth>
  );
}
