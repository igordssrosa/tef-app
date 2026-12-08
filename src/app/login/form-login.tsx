"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { entrar } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mensagem } from "@/components/mensagem";

export function FormLogin() {
  const params = useSearchParams();
  const [estado, acao, enviando] = useActionState(entrar, undefined);

  const erroLink =
    params.get("erro") === "link"
      ? "O link expirou, já foi usado ou foi aberto em outro navegador. Peça um novo em “Esqueci minha senha” e abra o e-mail no mesmo aparelho."
      : undefined;

  return (
    <form action={acao} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={params.get("next") ?? "/"} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className="h-11"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="senha">Senha</Label>
          <Link
            href="/esqueci-senha"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
        <Input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          className="h-11"
        />
      </div>

      <Mensagem erro={estado?.erro ?? erroLink} />

      <Button type="submit" size="lg" className="h-11" disabled={enviando}>
        {enviando && <Loader2 className="animate-spin" />}
        Entrar
      </Button>
    </form>
  );
}
