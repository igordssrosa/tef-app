import { Loader2 } from "lucide-react";

export function Carregando() {
  return (
    <div className="flex flex-1 items-center justify-center p-8 text-muted-foreground">
      <Loader2 className="size-6 animate-spin" aria-label="Carregando" />
    </div>
  );
}
