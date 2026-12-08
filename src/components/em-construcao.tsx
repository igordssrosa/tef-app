import { Hammer } from "lucide-react";

/** Página provisória para telas que serão construídas nas próximas fases. */
export function EmConstrucao({
  titulo,
  fase,
  children,
}: {
  titulo: string;
  fase: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
      <div className="flex items-start gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        <Hammer className="mt-0.5 size-4 shrink-0" />
        <p>Em construção: esta tela chega na Fase {fase}.</p>
      </div>
      {children}
    </div>
  );
}
