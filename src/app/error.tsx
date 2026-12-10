"use client"; // Telas de erro precisam rodar no navegador

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Aparece quando algo quebra ao montar uma página (ex.: banco fora do ar,
 * internet caiu). O resto do app (menus) continua funcionando.
 */
export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">Algo deu errado</h1>
      <p className="text-sm text-balance text-muted-foreground">
        Não foi possível carregar esta tela. Confira a internet e tente de novo. Se continuar,
        avise o admin.
      </p>
      <div className="flex gap-2">
        <Button className="h-11" onClick={() => retry()}>
          <RotateCw />
          Tentar de novo
        </Button>
        <Button variant="outline" className="h-11" nativeButton={false} render={<Link href="/" />}>
          Ir para o início
        </Button>
      </div>
    </div>
  );
}
