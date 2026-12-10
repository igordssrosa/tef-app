import Image from "next/image";
import { cn } from "@/lib/utils";
import { iniciais } from "@/lib/membros/tipos";

/**
 * Foto quadrada do membro. Sem foto, mostra as iniciais em tom neutro.
 * `sizes` ajuda o navegador a baixar só o tamanho necessário.
 */
export function FotoMembro({
  url,
  nome,
  sizes,
  className,
  prioridade = false,
}: {
  url: string | null;
  nome: string;
  sizes: string;
  className?: string;
  prioridade?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative aspect-square overflow-hidden bg-muted [container-type:inline-size]",
        className,
      )}
    >
      {url ? (
        <Image
          src={url}
          alt={`Foto de ${nome}`}
          fill
          sizes={sizes}
          preload={prioridade}
          className="object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center font-medium tracking-tight text-muted-foreground [font-size:clamp(0.75rem,34cqw,5rem)]"
        >
          {iniciais(nome)}
        </span>
      )}
    </div>
  );
}
