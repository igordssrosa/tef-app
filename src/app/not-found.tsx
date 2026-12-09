import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Endereço que não existe, ou jogo/membro/competição que foi apagado. */
export default function NaoEncontrado() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <SearchX className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-bold">Página não encontrada</h1>
      <p className="text-sm text-muted-foreground">
        O endereço pode estar errado ou o item pode ter sido apagado.
      </p>
      <Button className="h-11" nativeButton={false} render={<Link href="/" />}>
        Ir para o início
      </Button>
    </div>
  );
}
