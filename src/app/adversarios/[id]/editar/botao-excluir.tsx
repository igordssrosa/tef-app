"use client";

import { excluirAdversario } from "@/app/adversarios/actions";
import { BotaoExcluir } from "@/components/form/botao-excluir";

export function BotaoExcluirAdversario({ id, nome }: { id: string; nome: string }) {
  return (
    <BotaoExcluir
      acao={() => excluirAdversario(id)}
      rotulo="Excluir adversário"
      titulo={`Excluir ${nome}?`}
      descricao="Só dá para excluir um adversário sem jogos. Se ele tiver jogos, o sistema vai recusar."
    />
  );
}
