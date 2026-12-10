import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Landmark, Users } from "lucide-react";
import { exigirSessao } from "@/lib/sessao";
import { contarSemMensalidade, listarMensalidadesDoMes } from "@/lib/financeiro/dados";
import { comLinks, lerSaldo, listarCaixaDoMes } from "@/lib/caixa/dados";
import { resumirCaixa } from "@/lib/caixa/tipos";
import { listarJogosPublicos } from "@/lib/jogos/dados";
import { dataNumerica } from "@/lib/datas";
import {
  lerMes,
  mesAtual,
  rotuloMes,
  somarMeses,
  visivelNoFinanceiro,
} from "@/lib/financeiro/tipos";
import { Carregando } from "@/components/carregando";
import { BotaoRelatorio } from "@/components/relatorios/botao-relatorio";
import { CartaoSaldo, ResumoCaixaMes, SaidasPorCategoria } from "@/components/financeiro/caixa";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BotaoGerar } from "./botao-gerar";
import { ListaMensalidades } from "./lista-mensalidades";
import { ListaCaixa } from "./lista-caixa";

type Aba = "mensalidades" | "caixa";

/** Endereço de uma aba num mês: /financeiro?mes=2026-12&aba=caixa */
function enderecoFinanceiro(mes: string, aba: Aba) {
  return `/financeiro?mes=${mes}${aba === "caixa" ? "&aba=caixa" : ""}`;
}

export const metadata: Metadata = { title: "Financeiro" };

// Privada: o proxy exige login e exigirSessao() confere de novo no servidor.
// O banco (RLS) só entrega mensalidades para a diretoria.
export default function PaginaFinanceiro({ searchParams }: PageProps<"/financeiro">) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-8">
      <Suspense
        fallback={
          <>
            <Titulo />
            <Carregando />
          </>
        }
      >
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/financeiro">, "searchParams">) {
  const sessao = await exigirSessao();
  const params = await searchParams;
  const mes = lerMes(params.mes);
  const aba: Aba = params.aba === "caixa" ? "caixa" : "mensalidades";
  const podeEditar = sessao.papel === "admin" || sessao.papel === "tesoureiro";

  const ano = mes.slice(0, 4);
  const relatorios =
    aba === "caixa"
      ? [
          { rotulo: `Caixa de ${rotuloMes(mes)}`, caminho: `/relatorios/caixa?mes=${mes}` },
          { rotulo: `Caixa do ano de ${ano}`, caminho: `/relatorios/caixa?ano=${ano}` },
        ]
      : [{ rotulo: `Mensalidades de ${rotuloMes(mes)}`, caminho: `/relatorios/mensalidades?mes=${mes}` }];

  return (
    <>
      <Titulo>
        <BotaoRelatorio key={`${aba}-${mes}`} opcoes={relatorios} />
      </Titulo>
      <Abas mes={mes} aba={aba} />
      <SeletorMes mes={mes} aba={aba} />
      {aba === "caixa" ? (
        <Caixa mes={mes} podeEditar={podeEditar} />
      ) : (
        <Mensalidades mes={mes} podeEditar={podeEditar} />
      )}
    </>
  );
}

async function Mensalidades({ mes, podeEditar }: { mes: string; podeEditar: boolean }) {
  const todas = await listarMensalidadesDoMes(mes);
  const faltam = await contarSemMensalidade(new Set(todas.map((m) => m.membro_id)));
  const itens = todas.filter(visivelNoFinanceiro);

  return (
    <>
      {podeEditar && <BotaoGerar key={`gerar-${mes}`} mes={mes} faltam={faltam} />}

      {itens.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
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

/** Caixa do mês: saldo geral, resumo do mês, para onde foi o dinheiro e a lista. */
async function Caixa({ mes, podeEditar }: { mes: string; podeEditar: boolean }) {
  const [itens, saldo, jogos] = await Promise.all([
    listarCaixaDoMes(mes),
    lerSaldo(),
    // Só quem lança escolhe o jogo (lista pública, vem do cache).
    podeEditar ? listarJogosPublicos() : Promise.resolve([]),
  ]);
  const lancamentos = await comLinks(itens);
  const resumo = resumirCaixa(itens);

  return (
    <>
      {saldo && <CartaoSaldo saldo={saldo} />}
      <ResumoCaixaMes resumo={resumo} />
      <ListaCaixa
        key={`caixa-${mes}`}
        lancamentos={lancamentos}
        resumo={resumo}
        mes={mes}
        jogos={jogos.map((j) => ({ id: j.id, rotulo: `${dataNumerica(j.data)} · ${j.adversario_nome}` }))}
        podeEditar={podeEditar}
      />
      <SaidasPorCategoria resumo={resumo} />
      {!podeEditar && (
        <p className="text-center text-xs text-muted-foreground">
          Só o tesoureiro e o admin lançam no caixa.
        </p>
      )}
    </>
  );
}

function Titulo({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex min-h-9 items-end justify-between gap-2">
      <h1 className="titulo-pagina">Financeiro</h1>
      {children}
    </div>
  );
}

/** Mensalidades | Caixa (a aba fica no endereço, junto com o mês). */
function Abas({ mes, aba }: { mes: string; aba: Aba }) {
  const abas = [
    { valor: "mensalidades" as const, rotulo: "Mensalidades", icone: Users },
    { valor: "caixa" as const, rotulo: "Caixa", icone: Landmark },
  ];
  return (
    <nav className="grid h-12 grid-cols-2 gap-1 rounded-xl bg-muted p-1" aria-label="Seções do financeiro">
      {abas.map(({ valor, rotulo, icone: Icone }) => (
        <Link
          key={valor}
          href={enderecoFinanceiro(mes, valor)}
          aria-current={aba === valor ? "page" : undefined}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors [&_svg]:size-4",
            aba === valor ? "bg-background shadow-sm dark:bg-input/40" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icone />
          {rotulo}
        </Link>
      ))}
    </nav>
  );
}

/** ‹ dezembro de 2026 › (o mês fica no endereço: /financeiro?mes=2026-12). */
function SeletorMes({ mes, aba }: { mes: string; aba: Aba }) {
  const atual = mesAtual();
  return (
    <div className="-my-2 flex items-center justify-between gap-2">
      <Button
        variant="ghost"
        className="size-11"
        aria-label="Mês anterior"
        nativeButton={false}
        render={<Link href={enderecoFinanceiro(somarMeses(mes, -1), aba)} />}
      >
        <ChevronLeft />
      </Button>
      <div className="flex flex-col items-center">
        <span className="text-lg font-semibold tracking-tight first-letter:uppercase">{rotuloMes(mes)}</span>
        {mes !== atual && (
          <Link href={enderecoFinanceiro(atual, aba)} className="text-xs text-muted-foreground hover:text-foreground hover:underline">
            Voltar para o mês atual
          </Link>
        )}
      </div>
      <Button
        variant="ghost"
        className="size-11"
        aria-label="Próximo mês"
        nativeButton={false}
        render={<Link href={enderecoFinanceiro(somarMeses(mes, 1), aba)} />}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
