import type { Metadata } from "next";
import Link from "next/link";
import { ShieldX } from "lucide-react";

export const metadata: Metadata = { title: "Sem acesso" };

export default function PaginaSemAcesso() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <ShieldX className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-bold">Sem acesso</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Seu usuário não tem permissão para esta área. Se acha que é um engano,
        fale com o admin da diretoria.
      </p>
      <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
        Voltar para o início
      </Link>
    </div>
  );
}
