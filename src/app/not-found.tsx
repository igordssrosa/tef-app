import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Endereço que não existe, ou jogo/membro/competição que foi apagado. */
export default function NaoEncontrado() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <span className="font-numero text-7xl text-muted-foreground/60" aria-hidden>
        404
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">Página não encontrada</h1>
      <p className="text-sm text-muted-foreground">
        O endereço pode estar errado ou o item pode ter sido apagado.
      </p>
      <Button className="h-11" nativeButton={false} render={<Link href="/" />}>
        Ir para o início
      </Button>
    </div>
  );
}
