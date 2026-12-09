"use client";

import Image from "next/image";
import { cn } from "cn";
import { useClube } from "@/components/clube-provider";

/**
 * Escudo do time. Mostra a imagem enviada em Configurações; enquanto não
 * houver, um círculo azul com a sigla "TEF".
 */
export function Escudo({ className }: { className?: string }) {
  const { escudoUrl } = useClube();

  if (escudoUrl) {
    return (
      <span aria-hidden className={cn("relative block size-10 shrink-0", className)}>
        <Image src={escudoUrl} alt="" fill sizes="96px" className="object-contain" />
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-black tracking-tight text-primary-foreground ring-2 ring-white/80",
        className,
      )}
    >
      TEF
    </span>
  );
}

/** Nome do time (configurável em Configurações). */
export function NomeClube() {
  return <>{useClube().nome}</>;
}
