import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * Peças comuns dos formulários (membro, jogo, competição).
 */

/** Altura dos campos: 44px, confortável para o dedo no celular. */
export const classeCampo = "h-11";

/** Visual de <select> nativo igual ao <Input> (o nativo abre bem no celular). */
export const classeSelect = cn(
  "w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 md:text-sm",
  classeCampo,
);

export function Secao({
  titulo,
  dica,
  children,
}: {
  titulo: string;
  dica?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-2xl border p-4 md:p-5">
      <legend className="px-1.5 text-[15px] font-semibold tracking-tight">
        {titulo}
        {dica && <span className="ml-2 text-sm font-normal tracking-normal text-muted-foreground">{dica}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

export function Campo({
  id,
  rotulo,
  dica,
  erro,
  children,
}: {
  id: string;
  rotulo: string;
  dica?: string;
  erro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {erro ? (
        <p className="text-xs text-destructive">{erro}</p>
      ) : (
        dica && <p className="text-xs text-muted-foreground">{dica}</p>
      )}
    </div>
  );
}
