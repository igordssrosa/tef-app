import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Cabeçalho de uma seção (h2), com link opcional à direita. */
export function TituloSecao({
  titulo,
  href,
  link,
  className,
}: {
  titulo: React.ReactNode;
  href?: string;
  link?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-2", className)}>
      <h2 className="text-lg font-bold tracking-tight">{titulo}</h2>
      {href && link && (
        <Link
          href={href}
          className="flex shrink-0 items-center text-sm font-medium text-primary hover:underline"
        >
          {link}
          <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
