"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { redefinirSenha, type EstadoForm } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mensagem } from "@/components/mensagem";

export function FormRedefinirSenha() {
  const [estado, setEstado] = useState<EstadoForm>(undefined);
  const [enviando, iniciar] = useTransition();

  // O Next guarda a tela em segundo plano ao sair dela. Ao sair, limpa o
  // resultado: na próxima visita aparece o formulário de novo, e não o
  // "Senha alterada com sucesso" da vez anterior.
  useEffect(() => () => setEstado(undefined), []);

  function acao(formData: FormData) {
    iniciar(async () => {
      setEstado(await redefinirSenha(undefined, formData));
    });
  }

  if (estado?.ok) {
    return (
      <div className="flex flex-col gap-4">
        <Mensagem ok={estado.ok} />
        <Button
          size="lg"
          className="h-11"
          nativeButton={false}
          render={<Link href="/" />}
        >
          Ir para o início
        </Button>
      </div>
    );
  }

  return (
    <form action={acao} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="senha">Nova senha</Label>
        <Input
          id="senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="h-11"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmacao">Repita a nova senha</Label>
        <Input
          id="confirmacao"
          name="confirmacao"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="h-11"
        />
      </div>

      <Mensagem erro={estado?.erro} />

      <Button type="submit" size="lg" className="h-11" disabled={enviando}>
        {enviando && <Loader2 className="animate-spin" />}
        Salvar nova senha
      </Button>
    </form>
  );
}
