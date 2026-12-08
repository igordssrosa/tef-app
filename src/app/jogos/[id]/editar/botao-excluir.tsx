"use client";

import { excluirJogo } from "@/app/jogos/actions";
import { BotaoExcluir } from "@/components/form/botao-excluir";

export function BotaoExcluirJogo({ id, adversario }: { id: string; adversario: string }) {
  return (
    <BotaoExcluir
      acao={() => excluirJogo(id)}
      rotulo="Excluir jogo"
      titulo={`Excluir o jogo contra ${adversario}?`}
      descricao='Isso apaga o jogo para sempre. Se ele não aconteceu, prefira mudar a situação para "Cancelado".'
    />
  );
}
