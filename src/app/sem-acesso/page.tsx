import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";

export const metadata: Metadata = { title: "Sem acesso" };

export default function PaginaSemAcesso() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
        <ShieldX className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">Sem acesso</h1>
      <p className="text-sm text-balance text-muted-foreground">
        Seu usuário não tem permissão para esta área. Se acha que é um engano,
        fale com o admin da diretoria.
      </p>
      <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
        Voltar para o início
      </Link>
    </div>
  );
}
