"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, ChevronsUpDown, Loader2, Plus, Search } from "lucide-react";
import { salvarAdversario } from "@/app/adversarios/actions";
import type { Adversario } from "@/lib/jogos/tipos";
import { Mensagem } from "@/components/mensagem";
import { EscudoTime } from "@/components/escudo";
import { SeletorFoto, type FotoEscolhida } from "@/components/membros/seletor-foto";
import { Campo, classeCampo } from "@/components/form/campos";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn, normalizarTexto } from "@/lib/utils";

type Props = {
  id: string;
  adversarios: Adversario[];
  valor: string;
  onChange: (id: string) => void;
  /** Avisa o formulário que um adversário novo foi cadastrado. */
  onCriado: (adversario: Adversario) => void;
  invalido?: boolean;
};

/**
 * Campo de adversário: abre uma janela com busca e, se o time não
 * existir, permite cadastrar na hora (sem sair do formulário do jogo).
 */
export function SeletorAdversario({
  id,
  adversarios,
  valor,
  onChange,
  onCriado,
  invalido,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const [cidade, setCidade] = useState("");
  const [escudo, setEscudo] = useState<FotoEscolhida>({ tipo: "manter" });
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  const escolhido = adversarios.find((a) => a.id === valor);

  const termo = normalizarTexto(busca);
  const filtrados = useMemo(
    () =>
      adversarios.filter(
        (a) =>
          !termo ||
          normalizarTexto(a.nome).includes(termo) ||
          normalizarTexto(a.cidade ?? "").includes(termo),
      ),
    [adversarios, termo],
  );
  const existeIgual = adversarios.some((a) => normalizarTexto(a.nome) === termo);

  function abrir(aberto: boolean) {
    setAberto(aberto);
    if (aberto) {
      setBusca("");
      setCadastrando(false);
      setCidade("");
      setEscudo({ tipo: "manter" });
      setErro(undefined);
    }
  }

  function escolher(id: string) {
    onChange(id);
    setAberto(false);
  }

  function cadastrar() {
    setErro(undefined);
    iniciar(async () => {
      const fd = new FormData();
      fd.set("dados", JSON.stringify({ nome: busca.trim(), cidade: cidade.trim() }));
      if (escudo.tipo === "nova") fd.set("escudo", escudo.arquivo);
      const resultado = await salvarAdversario(null, fd);
      if ("erro" in resultado) {
        setErro(resultado.erro);
        return;
      }
      onCriado(resultado.adversario);
      escolher(resultado.adversario.id);
    });
  }

  return (
    <>
      <Button
        id={id}
        type="button"
        variant="outline"
        aria-invalid={invalido || undefined}
        onClick={() => abrir(true)}
        className={cn("w-full justify-between px-2.5 font-normal", classeCampo)}
      >
        <span className={cn("flex min-w-0 items-center gap-2", !escolhido && "text-muted-foreground")}>
          {escolhido && (
            <EscudoTime url={escolhido.escudo_url} nome={escolhido.nome} className="size-6 text-[9px]" />
          )}
          <span className="truncate">{escolhido ? escolhido.nome : "Escolher adversário"}</span>
        </span>
        <ChevronsUpDown className="text-muted-foreground" />
      </Button>

      <Dialog open={aberto} onOpenChange={abrir}>
        {/* No celular fica no alto da tela, para o teclado não cobrir. */}
        <DialogContent className="top-4 max-h-[calc(100dvh-2rem)] translate-y-0 overflow-y-auto sm:top-1/2 sm:-translate-y-1/2">
          <DialogHeader>
            <DialogTitle>{cadastrando ? "Novo adversário" : "Adversário"}</DialogTitle>
          </DialogHeader>

          {cadastrando ? (
            <div className="flex flex-col gap-4">
              <Campo id="novo-adversario-nome" rotulo="Nome do time">
                <Input
                  id="novo-adversario-nome"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  maxLength={60}
                  className={classeCampo}
                />
              </Campo>
              <Campo id="novo-adversario-cidade" rotulo="Cidade (opcional)">
                <Input
                  id="novo-adversario-cidade"
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  maxLength={60}
                  className={classeCampo}
                />
              </Campo>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Escudo (opcional)</span>
                <SeletorFoto
                  variante="escudo"
                  urlAtual={null}
                  nome={busca}
                  onChange={setEscudo}
                />
              </div>
              <Mensagem erro={erro} />
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 flex-1"
                  onClick={() => {
                    setCadastrando(false);
                    setEscudo({ tipo: "manter" }); // a prévia some junto com o campo
                  }}
                  disabled={salvando}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  className="h-11 flex-1"
                  onClick={cadastrar}
                  disabled={salvando || !busca.trim()}
                >
                  {salvando && <Loader2 className="animate-spin" />}
                  Cadastrar
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar time"
                  aria-label="Buscar adversário"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="h-11 pl-9"
                />
              </div>

              <ul className="-mx-1 flex max-h-72 flex-col overflow-y-auto">
                {filtrados.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => escolher(a.id)}
                      className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-muted"
                    >
                      <EscudoTime url={a.escudo_url} nome={a.nome} className="size-8 text-[10px]" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">{a.nome}</span>
                        {a.cidade && (
                          <span className="truncate text-xs text-muted-foreground">
                            {a.cidade}
                          </span>
                        )}
                      </span>
                      {a.id === valor && <Check className="size-4 text-primary" />}
                    </button>
                  </li>
                ))}
                {filtrados.length === 0 && (
                  <li className="px-2 py-3 text-sm text-muted-foreground">
                    {adversarios.length === 0
                      ? "Nenhum adversário cadastrado ainda."
                      : "Nenhum time encontrado."}
                  </li>
                )}
              </ul>

              {!existeIgual && (
                <Button
                  type="button"
                  variant="secondary"
                  className="h-11 justify-start"
                  onClick={() => {
                    setErro(undefined);
                    setCadastrando(true);
                  }}
                >
                  <Plus />
                  <span className="truncate">
                    {busca.trim() ? `Cadastrar “${busca.trim()}”` : "Cadastrar novo adversário"}
                  </span>
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
