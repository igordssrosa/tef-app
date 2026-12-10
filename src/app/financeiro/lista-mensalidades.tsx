"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { Banknote, Ellipsis, History, QrCode, RotateCcw, Trash2, Wallet } from "lucide-react";
import { alterarMensalidade, excluirMensalidade } from "@/app/financeiro/actions";
import {
  ROTULO_FORMA,
  alteracaoSchema,
  formatarReais,
  rotuloMes,
  somarMes,
  type Alteracao,
  type FormaPagamento,
  type Mensalidade,
} from "@/lib/financeiro/tipos";
import { nomeExibicao } from "@/lib/membros/tipos";
import { dataNumerica, hojeNoBrasil } from "@/lib/datas";
import { FotoMembro } from "@/components/membros/foto-membro";
import { BadgeSituacao } from "@/components/financeiro/badge-situacao";
import { ResumoMes } from "@/components/financeiro/resumo-mes";
import { Mensagem } from "@/components/mensagem";
import { classeCampo } from "@/components/form/campos";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Filtro = "todos" | "devendo" | "pago" | "isento";

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "devendo", rotulo: "Devendo" },
  { valor: "pago", rotulo: "Pagos" },
  { valor: "isento", rotulo: "Isentos" },
];

const ICONE_FORMA: Record<FormaPagamento, typeof QrCode> = {
  pix: QrCode,
  dinheiro: Banknote,
  outro: Wallet,
};

/** Alterar o status ou apagar a mensalidade. */
type Acao = Alteracao | { acao: "excluir"; id: string };

const devendo = (m: Mensalidade) => m.situacao === "pendente" || m.situacao === "atrasado";

/** Aplica a mudança na tela antes de o servidor responder. */
function aplicarAlteracao(m: Mensalidade, a: Alteracao): Mensalidade {
  switch (a.acao) {
    case "pagar":
      return { ...m, status: "pago", situacao: "pago", data_pagamento: a.data, forma_pagamento: a.forma };
    case "isentar":
      return { ...m, status: "isento", situacao: "isento", data_pagamento: null, forma_pagamento: null };
    case "reabrir":
      return {
        ...m,
        status: "pendente",
        situacao: hojeNoBrasil() > m.vencimento ? "atrasado" : "pendente",
        data_pagamento: null,
        forma_pagamento: null,
      };
  }
}

/**
 * Lista do mês com totais. Admin/tesoureiro tocam em "Pagar" e escolhem
 * a forma: a tela muda na hora (useOptimistic) e o servidor confirma em
 * seguida; se der erro, volta ao que está no banco e mostra a mensagem.
 * O diretor só vê.
 */
export function ListaMensalidades({
  itens,
  mes,
  podeEditar,
}: {
  itens: Mensalidade[];
  mes: string;
  podeEditar: boolean;
}) {
  const [naTela, aplicar] = useOptimistic(itens, (atual: Mensalidade[], a: Acao) =>
    a.acao === "excluir"
      ? atual.filter((m) => m.id !== a.id)
      : atual.map((m) => (m.id === a.id ? aplicarAlteracao(m, a) : m)),
  );
  const [, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [abertaId, setAbertaId] = useState<string | null>(null);

  const totais = somarMes(naTela);
  const aberta = naTela.find((m) => m.id === abertaId) ?? null;
  const visiveis = naTela.filter((m) =>
    filtro === "todos" ? true : filtro === "devendo" ? devendo(m) : m.situacao === filtro,
  );

  function alterar(a: Acao) {
    setAbertaId(null);
    setErro(undefined);
    iniciar(async () => {
      aplicar(a);
      try {
        const r = a.acao === "excluir" ? await excluirMensalidade(a.id) : await alterarMensalidade(a);
        if (r?.erro) setErro(r.erro);
      } catch (e) {
        // Redirecionamento (ex.: sessão expirou → /login) é do Next: deixa passar.
        const digest = (e as { digest?: unknown } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
        console.error("[financeiro]", e);
        setErro("Sem conexão com o servidor. Confira a internet e tente de novo.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <ResumoMes totais={totais} />
      <Mensagem erro={erro} />

      <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Filtrar por situação">
        {FILTROS.map((f) => {
          const quantidade =
            f.valor === "todos"
              ? naTela.length
              : f.valor === "devendo"
                ? totais.devendo
                : f.valor === "pago"
                  ? totais.pagos
                  : totais.isentos;
          return (
            <Button
              key={f.valor}
              role="tab"
              aria-selected={filtro === f.valor}
              size="sm"
              variant="outline"
              className={cn(
                "h-9 shrink-0 rounded-full px-3.5",
                filtro === f.valor &&
                  "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background dark:border-foreground dark:bg-foreground dark:hover:bg-foreground/90",
              )}
              onClick={() => setFiltro(f.valor)}
            >
              {f.rotulo}
              <span className="tabular-nums opacity-70">{quantidade}</span>
            </Button>
          );
        })}
      </div>

      {visiveis.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          {filtro === "devendo" ? "Ninguém devendo neste mês. 🎉" : "Ninguém nesta situação."}
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {visiveis.map((m) => (
            <Linha key={m.id} m={m} podeEditar={podeEditar} onAbrir={() => setAbertaId(m.id)} />
          ))}
        </ul>
      )}

      <Dialog open={aberta !== null} onOpenChange={(abrir) => !abrir && setAbertaId(null)}>
        <DialogContent>
          {aberta && <Detalhe key={aberta.id} m={aberta} mes={mes} onAlterar={alterar} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Linha({
  m,
  podeEditar,
  onAbrir,
}: {
  m: Mensalidade;
  podeEditar: boolean;
  onAbrir: () => void;
}) {
  const nome = nomeExibicao(m);
  return (
    <li className="flex items-center gap-3 py-2.5">
      <FotoMembro url={m.foto_url} nome={nome} sizes="40px" className="size-10 shrink-0 rounded-full" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Link href={`/elenco/${m.membro_id}`} className="truncate font-medium hover:underline">
          {nome}
        </Link>
        <span className="truncate text-xs text-muted-foreground">{detalhe(m)}</span>
      </div>
      <BadgeSituacao situacao={m.situacao} />
      {podeEditar &&
        (devendo(m) ? (
          <Button className="h-11 shrink-0 px-4" onClick={onAbrir} aria-label={`Registrar pagamento de ${nome}`}>
            Pagar
          </Button>
        ) : (
          <Button
            variant="ghost"
            className="size-11 shrink-0"
            onClick={onAbrir}
            aria-label={`Opções da mensalidade de ${nome}`}
          >
            <Ellipsis />
          </Button>
        ))}
    </li>
  );
}

/** Texto pequeno embaixo do nome. */
function detalhe(m: Mensalidade) {
  if (m.situacao === "pago" && m.data_pagamento && m.forma_pagamento) {
    return `${formatarReais(m.valor)} · ${ROTULO_FORMA[m.forma_pagamento]} em ${dataNumerica(m.data_pagamento)}`;
  }
  if (m.situacao === "isento") return "Não paga este mês";
  const quando = m.situacao === "atrasado" ? "Venceu" : "Vence";
  return `${formatarReais(m.valor)} · ${quando} em ${dataNumerica(m.vencimento)}`;
}

/** Conteúdo da janela: pagar (escolhendo a forma), isentar ou reabrir. */
function Detalhe({
  m,
  mes,
  onAlterar,
}: {
  m: Mensalidade;
  mes: string;
  onAlterar: (a: Acao) => void;
}) {
  const nome = nomeExibicao(m);
  const [data, setData] = useState(hojeNoBrasil());
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [erro, setErro] = useState<string>();

  function pagar(forma: FormaPagamento) {
    // Mesma validação do servidor (só a data pode estar errada aqui).
    const lido = alteracaoSchema.safeParse({ acao: "pagar", id: m.id, forma, data });
    if (!lido.success) return setErro(lido.error.issues[0].message);
    onAlterar(lido.data);
  }

  return (
    <div className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{nome}</DialogTitle>
        <DialogDescription className="first-letter:uppercase">
          {rotuloMes(mes)} · {formatarReais(m.valor)}
        </DialogDescription>
      </DialogHeader>

      {devendo(m) ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="data-pagamento">Data do pagamento</Label>
            <Input
              id="data-pagamento"
              type="date"
              max={hojeNoBrasil()}
              className={classeCampo}
              value={data}
              onChange={(e) => {
                setData(e.target.value);
                setErro(undefined);
              }}
              aria-invalid={!!erro}
            />
            {erro && <p className="text-sm text-destructive">{erro}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Pagou como? (um toque confirma)</span>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(ICONE_FORMA) as FormaPagamento[]).map((forma) => {
                const Icone = ICONE_FORMA[forma];
                return (
                  <Button key={forma} className="h-16 flex-col gap-1 text-base" onClick={() => pagar(forma)}>
                    <Icone className="size-5" />
                    {ROTULO_FORMA[forma]}
                  </Button>
                );
              })}
            </div>
          </div>

          <Button variant="outline" className={classeCampo} onClick={() => onAlterar({ acao: "isentar", id: m.id })}>
            Isentar este mês
          </Button>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 rounded-lg bg-muted p-3 text-sm">
            <BadgeSituacao situacao={m.situacao} />
            <span>{detalhe(m)}</span>
          </div>
          <Button
            variant="outline"
            className={cn(classeCampo, "text-destructive")}
            onClick={() => onAlterar({ acao: "reabrir", id: m.id })}
          >
            <RotateCcw />
            Voltar para pendente
          </Button>
        </>
      )}

      {/* Excluir pede um segundo toque (apaga de vez, não dá para desfazer). */}
      {confirmarExclusao ? (
        <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
          <p className="text-sm">
            Apagar a mensalidade de {nome} de {rotuloMes(mes)}?
            {m.status === "pago" && " O pagamento sai do caixa."}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className={classeCampo} onClick={() => setConfirmarExclusao(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              className={classeCampo}
              onClick={() => onAlterar({ acao: "excluir", id: m.id })}
            >
              Apagar
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="ghost"
          className={cn(classeCampo, "text-destructive")}
          onClick={() => setConfirmarExclusao(true)}
        >
          <Trash2 />
          Excluir mensalidade
        </Button>
      )}

      <Link
        href={`/elenco/${m.membro_id}#mensalidades`}
        className="flex items-center justify-center gap-1.5 text-sm text-primary hover:underline"
      >
        <History className="size-4" />
        Ver histórico de {nome}
      </Link>
    </div>
  );
}
