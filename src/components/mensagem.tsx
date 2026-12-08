import { CheckCircle2, CircleAlert } from "lucide-react";

/** Mensagem de erro ou sucesso dos formulários. */
export function Mensagem({ erro, ok }: { erro?: string; ok?: string }) {
  if (erro) {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
      >
        <CircleAlert className="mt-0.5 size-4 shrink-0" />
        {erro}
      </p>
    );
  }
  if (ok) {
    return (
      <p
        role="status"
        className="flex items-start gap-2 rounded-lg bg-green-600/10 p-3 text-sm text-green-800"
      >
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        {ok}
      </p>
    );
  }
  return null;
}
