import { Suspense } from "react";
import type { Metadata } from "next";
import { exigirSessao } from "@/lib/sessao";
import { lerAjustes, listarUsuarios } from "@/lib/clube/dados";
import { listarMembrosPublicos } from "@/lib/membros/dados";
import { nomeExibicao } from "@/lib/membros/tipos";
import { Carregando } from "@/components/carregando";
import { FormAjustes } from "./form-ajustes";
import { FormEscudo } from "./form-escudo";
import { Usuarios } from "./usuarios";

export const metadata: Metadata = { title: "Configurações" };

// Privada e só para admin: o proxy exige login, exigirSessao(["admin"])
// confere o papel e o banco (RLS e listar_usuarios) confere de novo.
export default function PaginaConfiguracoes() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </div>
  );
}

async function Conteudo() {
  const sessao = await exigirSessao(["admin"]);
  const [ajustes, usuarios, membros] = await Promise.all([
    lerAjustes(),
    listarUsuarios(),
    listarMembrosPublicos(),
  ]);

  // Para ligar um login a uma pessoa do elenco (só ativos).
  const opcoesMembro = membros
    .filter((m) => m.ativo)
    .map((m) => ({ id: m.id, nome: nomeExibicao(m) }));

  return (
    <>
      <Usuarios usuarios={usuarios} membros={opcoesMembro} meuId={sessao.userId} />
      <FormEscudo escudoUrl={ajustes.escudoUrl} />
      <FormAjustes
        nome={ajustes.nome}
        valorMensalidade={ajustes.valorMensalidade}
        diaVencimento={ajustes.diaVencimento}
      />
    </>
  );
}
