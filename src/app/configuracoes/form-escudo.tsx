"use client";

import { useRef, useState, useTransition } from "react";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import { salvarEscudo } from "./actions";
import { chamarAcao } from "./chamar-acao";
import { Escudo } from "@/components/escudo";
import { Secao } from "@/components/form/campos";
import { Mensagem } from "@/components/mensagem";
import { Button } from "@/components/ui/button";

const TAMANHO_MAXIMO = 800 * 1024; // 800 KB (limite de envio do servidor: 1 MB)

/**
 * Escudo do time: aparece no site, no ícone do app instalado no celular e
 * na prévia de links. PNG com fundo transparente fica melhor.
 */
export function FormEscudo({ escudoUrl }: { escudoUrl: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [enviando, iniciar] = useTransition();
  const [resultado, setResultado] = useState<{ erro?: string; ok?: string }>({});

  function enviar(formData: FormData) {
    setResultado({});
    iniciar(async () => {
      setResultado(await chamarAcao(() => salvarEscudo(formData)));
    });
  }

  function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (!["image/png", "image/jpeg"].includes(arquivo.type)) {
      setResultado({ erro: "O escudo precisa ser PNG ou JPEG." });
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
      setResultado({ erro: "Imagem muito grande (máx. 800 KB)." });
      return;
    }
    const dados = new FormData();
    dados.set("escudo", arquivo);
    enviar(dados);
  }

  function remover() {
    const dados = new FormData();
    dados.set("remover", "1");
    enviar(dados);
  }

  return (
    <Secao titulo="Escudo" dica="PNG ou JPEG, até 800 KB">
      <div className="flex items-center gap-4">
        <Escudo className="size-20 text-xl" />
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={escolher}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={enviando}
            onClick={() => inputRef.current?.click()}
          >
            {enviando ? <Loader2 className="animate-spin" /> : <ImageUp />}
            {escudoUrl ? "Trocar escudo" : "Enviar escudo"}
          </Button>
          {escudoUrl && (
            <Button
              type="button"
              variant="ghost"
              className="w-fit text-destructive"
              disabled={enviando}
              onClick={remover}
            >
              <Trash2 />
              Remover
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Dica: use uma imagem quadrada com fundo transparente. Quem já instalou o app no
        celular precisa reinstalar para ver o ícone novo.
      </p>
      <Mensagem erro={resultado.erro} ok={resultado.ok} />
    </Secao>
  );
}
