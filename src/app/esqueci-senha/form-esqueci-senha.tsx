"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { enviarRecuperacao } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mensagem } from "@/components/mensagem";

export function FormEsqueciSenha() {
  const [estado, acao, enviando] = useActionState(enviarRecuperacao, undefined);

  return (
    <form action={acao} className="flex flex-col gap-4">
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

      <Mensagem erro={estado?.erro} ok={estado?.ok} />

      <Button type="submit" size="lg" className="h-11" disabled={enviando}>
        {enviando && <Loader2 className="animate-spin" />}
        Enviar link
      </Button>

      <Link
        href="/login"
        className="text-center text-sm text-primary underline-offset-4 hover:underline"
      >
        Voltar para o login
      </Link>
    </form>
  );
}
