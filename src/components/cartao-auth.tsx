import { Escudo } from "@/components/escudo";

/**
 * Moldura das telas de login, esqueci a senha e redefinir senha:
 * escudo, título e o formulário, centralizados e sem caixa em volta
 * (no computador ganha uma borda fina para não "flutuar" na tela larga).
 */
export function CartaoAuth({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-8 md:rounded-3xl md:border md:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Escudo className="size-14 text-base" />
          <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{titulo}</h1>
          {descricao && <p className="text-sm text-balance text-muted-foreground">{descricao}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
