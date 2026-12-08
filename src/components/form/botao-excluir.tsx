"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Mensagem } from "@/components/mensagem";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** Server Action que exclui (já com o id). Se der certo, redireciona. */
  acao: () => Promise<{ erro: string } | undefined>;
  /** Texto do botão, ex.: "Excluir jogo". */
  rotulo: string;
  /** Pergunta da confirmação, ex.: "Excluir o jogo contra X?". */
  titulo: string;
  descricao: string;
};

/** Exclusão definitiva, no fim da página de edição e com confirmação. */
export function BotaoExcluir({ acao, rotulo, titulo, descricao }: Props) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string>();
  const [excluindo, iniciar] = useTransition();

  function excluir() {
    iniciar(async () => {
      const resultado = await acao();
      if (resultado?.erro) {
        setErro(resultado.erro);
        setAberto(false);
      }
    });
  }

  return (
    <div className="mt-4 flex flex-col gap-2 border-t pt-4">
      <Mensagem erro={erro} />
      <AlertDialog open={aberto} onOpenChange={setAberto}>
        <AlertDialogTrigger
          render={<Button variant="ghost" className="w-fit text-destructive" />}
        >
          <Trash2 />
          {rotulo}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{titulo}</AlertDialogTitle>
            <AlertDialogDescription>{descricao}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" onClick={excluir} disabled={excluindo}>
              {excluindo && <Loader2 className="animate-spin" />}
              Excluir
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
