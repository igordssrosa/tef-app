"use client";

import Image from "next/image";
import { cn } from "cn";
import { useClube } from "@/components/clube-provider";

/**
 * Escudo do TEF. Mostra a imagem enviada em Configurações; enquanto não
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
        "grid size-10 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold tracking-tight text-primary-foreground",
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

/** "Vila Nova FC" → "VN" (pula palavras curtas como "de", "FC"). */
export function iniciaisTime(nome: string) {
  const iniciais = nome
    .split(/\s+/)
    .filter((p) => p.length > 2 || /\d/.test(p))
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  return iniciais || nome.slice(0, 1).toUpperCase();
}

/**
 * Escudo de um adversário. Sem imagem: as iniciais num círculo neutro.
 * O tamanho vem do `className` (ex.: "size-10").
 */
export function EscudoTime({
  url,
  nome,
  className,
}: {
  url: string | null | undefined;
  nome: string;
  className?: string;
}) {
  if (url) {
    return (
      <span aria-hidden className={cn("relative block size-10 shrink-0", className)}>
        <Image src={url} alt="" fill sizes="128px" className="object-contain" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold tracking-tight text-muted-foreground ring-1 ring-border",
        className,
      )}
    >
      {iniciaisTime(nome)}
    </span>
  );
}
