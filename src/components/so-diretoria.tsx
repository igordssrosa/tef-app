import { Suspense, type ReactNode } from "react";
import { getSessao, type Papel } from "@/lib/sessao";

type Props = {
  children: ReactNode;
  /** Restringe a alguns papéis. Sem isso, qualquer membro da diretoria vê. */
  papeis?: Papel[];
  /** O que mostrar para quem não tem acesso (padrão: nada). */
  fallback?: ReactNode;
};

/**
 * Mostra o conteúdo só para a diretoria logada (botões de editar, súmula +1,
 * dados pessoais...). Para visitantes, mostra o fallback.
 *
 * Esconder na tela é só conforto: a segurança de verdade está no RLS do banco
 * e na checagem de sessão em cada Server Action.
 */
export function SoDiretoria({ children, papeis, fallback = null }: Props) {
  return (
    <Suspense fallback={fallback}>
      <Verificar papeis={papeis} fallback={fallback}>
        {children}
      </Verificar>
    </Suspense>
  );
}

async function Verificar({ children, papeis, fallback }: Props) {
  const sessao = await getSessao();
  const papel = sessao?.papel;
  if (!papel || (papeis && !papeis.includes(papel))) return fallback;
  return children;
}
