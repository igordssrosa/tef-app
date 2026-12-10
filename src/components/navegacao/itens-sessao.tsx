"use client";

import Link from "next/link";
import { KeyRound, LogIn, LogOut } from "lucide-react";
import { sair } from "@/app/auth/actions";
import { permissoes, useSessao } from "@/components/sessao-provider";
import { ITEM_CONFIGURACOES, ITEM_FINANCEIRO, type ItemNav } from "./itens";

/**
 * Itens que dependem de quem está logado: Financeiro (diretoria),
 * Configurações (admin). Suspende até a sessão chegar.
 */
export function ItensPrivados({
  renderItem,
}: {
  renderItem: (item: ItemNav) => React.ReactNode;
}) {
  const { ehDiretoria, ehAdmin } = permissoes(useSessao());
  return (
    <>
      {ehDiretoria && renderItem(ITEM_FINANCEIRO)}
      {ehAdmin && renderItem(ITEM_CONFIGURACOES)}
    </>
  );
}

/** "Área da diretoria" para visitantes; e-mail + "Sair" para quem está logado. */
export function BlocoConta({
  className,
  aoNavegar,
}: {
  className?: string;
  aoNavegar?: () => void;
}) {
  const sessao = useSessao();

  if (!sessao) return <LinkAreaDiretoria className={className} aoNavegar={aoNavegar} />;

  return (
    <div className={className}>
      <p className="truncate px-3 pb-1 text-xs text-muted-foreground" title={sessao.email ?? ""}>
        {sessao.email}
        {sessao.papel && <span className="block capitalize">{sessao.papel}</span>}
      </p>
      <Link
        href="/redefinir-senha"
        onClick={aoNavegar}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <KeyRound className="size-4" />
        Trocar senha
      </Link>
      <form action={sair}>
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-4" />
          Sair
        </button>
      </form>
    </div>
  );
}

export function LinkAreaDiretoria({
  className,
  aoNavegar,
}: {
  className?: string;
  aoNavegar?: () => void;
}) {
  return (
    <div className={className}>
      <Link
        href="/login"
        onClick={aoNavegar}
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <LogIn className="size-4" />
        Área da diretoria
      </Link>
    </div>
  );
}
