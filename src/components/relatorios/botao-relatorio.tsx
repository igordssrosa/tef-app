"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, FileSpreadsheet, FileText, Loader2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Mensagem } from "@/components/mensagem";
import { cn } from "@/lib/utils";
import type { Formato } from "@/lib/relatorios/modelo";

/** Um relatório que dá para baixar (ex.: "Caixa de dezembro"). */
export type OpcaoRelatorio = {
  rotulo: string;
  /** Endereço sem o formato, ex.: "/relatorios/caixa?mes=2026-12". */
  caminho: string;
};

const ROTULO_FORMATO: Record<Formato, string> = { pdf: "PDF", xlsx: "Excel" };
const ICONE_FORMATO = { pdf: FileText, xlsx: FileSpreadsheet };

// ---------------------------------------------------------------------
// Compartilhar: só no celular (toque) e quando o navegador aceita arquivos
// ---------------------------------------------------------------------

function podeCompartilharArquivos() {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  if (!window.matchMedia("(pointer: coarse)").matches) return false;
  try {
    return navigator.canShare({ files: [new File([""], "teste.pdf", { type: "application/pdf" })] });
  } catch {
    return false;
  }
}

const nada = () => () => {};

/** Busca o arquivo no servidor (com a sessão, para os relatórios privados). */
async function buscarArquivo(caminho: string, formato: Formato): Promise<File> {
  const url = `${caminho}${caminho.includes("?") ? "&" : "?"}formato=${formato}`;
  const resposta = await fetch(url);
  if (!resposta.ok) {
    const texto = resposta.headers.get("content-type")?.startsWith("text/plain")
      ? await resposta.text()
      : "";
    throw new Error(texto || "Não foi possível gerar o relatório. Tente de novo.");
  }
  const nome =
    /filename="([^"]+)"/.exec(resposta.headers.get("content-disposition") ?? "")?.[1] ??
    `relatorio.${formato}`;
  const blob = await resposta.blob();
  return new File([blob], nome, { type: blob.type });
}

/** Salva o arquivo no aparelho (link temporário + clique). */
function salvar(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a");
  a.href = url;
  a.download = arquivo.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Dá tempo para o navegador começar o download antes de liberar.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Botão "Baixar" das telas: abre uma janela com os relatórios disponíveis,
 * cada um em PDF ou Excel. No celular dá para escolher "Compartilhar"
 * (manda o arquivo direto para o WhatsApp).
 */
export function BotaoRelatorio({ opcoes, className }: { opcoes: OpcaoRelatorio[]; className?: string }) {
  const compartilhavel = useSyncExternalStore(nada, podeCompartilharArquivos, () => false);
  const [modo, setModo] = useState<"baixar" | "compartilhar">("baixar");
  const [gerando, setGerando] = useState<string | null>(null);
  const [erro, setErro] = useState<string>();
  /** Arquivo pronto que o navegador não deixou compartilhar sozinho (pede outro toque). */
  const [pendente, setPendente] = useState<File | null>(null);

  async function compartilhar(arquivo: File) {
    // Nem todo tipo de arquivo pode ser compartilhado (o Chrome do Android
    // não aceita .xlsx): nesse caso, só baixa.
    if (!navigator.canShare?.({ files: [arquivo] })) {
      setPendente(null);
      salvar(arquivo);
      return;
    }
    try {
      await navigator.share({ files: [arquivo], title: arquivo.name });
      setPendente(null);
    } catch (e) {
      const nome = e instanceof DOMException ? e.name : "";
      if (nome === "AbortError") return; // a pessoa fechou a janela de compartilhar
      if (nome === "NotAllowedError") {
        // O navegador exige um toque "fresco": demorou para gerar o arquivo.
        setPendente(arquivo);
        return;
      }
      salvar(arquivo);
    }
  }

  async function gerar(caminho: string, formato: Formato) {
    const chave = `${caminho}|${formato}`;
    setGerando(chave);
    setErro(undefined);
    setPendente(null);
    try {
      const arquivo = await buscarArquivo(caminho, formato);
      if (modo === "compartilhar" && compartilhavel) await compartilhar(arquivo);
      else salvar(arquivo);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o relatório.");
    } finally {
      setGerando(null);
    }
  }

  return (
    <Dialog
      onOpenChange={(aberto) => {
        if (!aberto) {
          setErro(undefined);
          setPendente(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" className={className} />}>
        <Download />
        Baixar
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Baixar relatório</DialogTitle>
          <DialogDescription>Com os filtros que estão na tela.</DialogDescription>
        </DialogHeader>

        {compartilhavel && (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="O que fazer com o arquivo">
            {(["baixar", "compartilhar"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={modo === m}
                onClick={() => setModo(m)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-md text-sm font-medium [&_svg]:size-4",
                  modo === m ? "bg-background shadow-sm" : "text-muted-foreground",
                )}
              >
                {m === "baixar" ? <Download /> : <Share2 />}
                {m === "baixar" ? "Baixar" : "Compartilhar"}
              </button>
            ))}
          </div>
        )}

        <ul className="flex flex-col gap-3">
          {opcoes.map((o) => (
            <li key={o.caminho} className="flex flex-col gap-1.5">
              <span className="font-medium">{o.rotulo}</span>
              <div className="grid grid-cols-2 gap-2">
                {(["pdf", "xlsx"] as const).map((formato) => {
                  const Icone = ICONE_FORMATO[formato];
                  const ocupado = gerando === `${o.caminho}|${formato}`;
                  return (
                    <Button
                      key={formato}
                      variant="secondary"
                      className="h-11"
                      disabled={gerando !== null}
                      onClick={() => gerar(o.caminho, formato)}
                    >
                      {ocupado ? <Loader2 className="animate-spin" /> : <Icone />}
                      {ROTULO_FORMATO[formato]}
                    </Button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>

        {pendente && (
          <Button className="h-11" onClick={() => compartilhar(pendente)}>
            <Share2 />
            Compartilhar {pendente.name}
          </Button>
        )}
        <Mensagem erro={erro} />
      </DialogContent>
    </Dialog>
  );
}
