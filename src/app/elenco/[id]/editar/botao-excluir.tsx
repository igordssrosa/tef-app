"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { excluirMembro } from "@/app/elenco/actions";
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

/**
 * Exclusão definitiva, escondida no fim da página e com confirmação.
 * O normal é DESATIVAR (liga/desliga "Ativo" no formulário).
 */
export function BotaoExcluir({ id, nome }: { id: string; nome: string }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string>();
  const [excluindo, iniciar] = useTransition();

  function excluir() {
    iniciar(async () => {
      const resultado = await excluirMembro(id); // se der certo, redireciona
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
          Excluir membro
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso apaga o cadastro e a foto para sempre. Se a pessoa só saiu do
              time, prefira desmarcar &quot;Ativo&quot;: o histórico continua.
            </AlertDialogDescription>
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
