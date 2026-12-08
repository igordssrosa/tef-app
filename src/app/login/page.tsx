import { Suspense } from "react";
import type { Metadata } from "next";
import { CartaoAuth } from "@/components/cartao-auth";
import { FormLogin } from "./form-login";

export const metadata: Metadata = { title: "Área da diretoria" };

export default function PaginaLogin() {
  return (
    <CartaoAuth
      titulo="Área da diretoria"
      descricao="Entre com o e-mail e a senha cadastrados pelo admin."
    >
      {/* O formulário lê ?next= da URL, por isso fica em <Suspense>. */}
      <Suspense>
        <FormLogin />
      </Suspense>
    </CartaoAuth>
  );
}
