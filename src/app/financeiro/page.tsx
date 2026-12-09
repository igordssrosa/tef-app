import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { exigirSessao } from "@/lib/sessao";
import { contarSemMensalidade, listarMensalidadesDoMes } from "@/lib/financeiro/dados";
import {
  lerMes,
  mesAtual,
  rotuloMes,
  somarMeses,
  visivelNoFinanceiro,
} from "@/lib/financeiro/tipos";
import { Carregando } from "@/components/carregando";
import { Button } from "@/components/ui/button";
import { BotaoGerar } from "./botao-gerar";
import { ListaMensalidades } from "./lista-mensalidades";

export const metadata: Metadata = { title: "Financeiro" };

// Privada: o proxy exige login e exigirSessao() confere de novo no servidor.
// O banco (RLS) só entrega mensalidades para a diretoria.
export default function PaginaFinanceiro({ searchParams }: PageProps<"/financeiro">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Financeiro</h1>
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/financeiro">, "searchParams">) {
  const sessao = await exigirSessao();
  const mes = lerMes((await searchParams).mes);
  const podeEditar = sessao.papel === "admin" || sessao.papel === "tesoureiro";

  const todas = await listarMensalidadesDoMes(mes);
  const faltam = await contarSemMensalidade(new Set(todas.map((m) => m.membro_id)));
  const itens = todas.filter(visivelNoFinanceiro);

  return (
    <>
      <SeletorMes mes={mes} />

      {podeEditar && <BotaoGerar key={`gerar-${mes}`} mes={mes} faltam={faltam} />}

      {itens.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          {faltam === 0
            ? "Nenhum jogador ativo no elenco para cobrar."
            : podeEditar
              ? `As mensalidades de ${rotuloMes(mes)} ainda não foram geradas. Toque no botão acima.`
              : `As mensalidades de ${rotuloMes(mes)} ainda não foram geradas. Quem gera é o tesoureiro ou o admin.`}
        </p>
      ) : (
        <ListaMensalidades key={`lista-${mes}`} itens={itens} mes={mes} podeEditar={podeEditar} />
      )}

      {!podeEditar && itens.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          Só o tesoureiro e o admin registram pagamentos.
        </p>
      )}
    </>
  );
}

/** ‹ dezembro de 2026 › (o mês fica no endereço: /financeiro?mes=2026-12). */
function SeletorMes({ mes }: { mes: string }) {
  const atual = mesAtual();
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border p-1">
      <Button
        variant="ghost"
        className="size-11"
        aria-label="Mês anterior"
        nativeButton={false}
        render={<Link href={`/financeiro?mes=${somarMeses(mes, -1)}`} />}
      >
        <ChevronLeft />
      </Button>
      <div className="flex flex-col items-center">
        <span className="font-semibold first-letter:uppercase">{rotuloMes(mes)}</span>
        {mes !== atual && (
          <Link href={`/financeiro?mes=${atual}`} className="text-xs text-primary hover:underline">
            Voltar para o mês atual
          </Link>
        )}
      </div>
      <Button
        variant="ghost"
        className="size-11"
        aria-label="Próximo mês"
        nativeButton={false}
        render={<Link href={`/financeiro?mes=${somarMeses(mes, 1)}`} />}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
