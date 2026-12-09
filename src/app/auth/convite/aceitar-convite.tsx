"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Mensagem } from "@/components/mensagem";

/** Lê os tokens do "#" do link, grava a sessão e segue para criar a senha. */
export function AceitarConvite() {
  const [erro, setErro] = useState<string | null>(null);
  // O link só pode ser lido uma vez (no modo de desenvolvimento o React
  // roda o efeito duas vezes).
  const iniciado = useRef(false);

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    // O resultado chega depois (promessa): só então mostra o erro, se houver.
    aceitar().then((mensagem) => {
      if (mensagem) setErro(mensagem);
      // Navegação completa: o servidor passa a enxergar o novo login.
      else window.location.replace("/redefinir-senha");
    });
  }, []);

  if (erro) {
    return (
      <div className="flex flex-col gap-4">
        <Mensagem erro={erro} />
        <Link href="/login" className="text-center text-sm underline underline-offset-4">
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex justify-center p-4 text-muted-foreground">
      <Loader2 className="size-6 animate-spin" aria-label="Carregando" />
    </div>
  );
}

/** Devolve a mensagem de erro, ou null se a sessão foi gravada. */
async function aceitar(): Promise<string | null> {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  // Tira os tokens da barra de endereço (e do histórico) na hora.
  window.history.replaceState(null, "", window.location.pathname);

  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  if (!accessToken || !refreshToken) {
    // Ex.: #error=access_denied&error_code=otp_expired (link vencido ou já usado)
    return hash.get("error_code") === "otp_expired"
      ? "Este convite venceu ou já foi usado. Peça um novo ao admin."
      : "Link de convite inválido. Peça um novo ao admin.";
  }

  // setSession confere o token no Supabase antes de aceitar.
  const { error } = await createClient().auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  return error ? "Não foi possível validar o convite. Peça um novo ao admin." : null;
}
