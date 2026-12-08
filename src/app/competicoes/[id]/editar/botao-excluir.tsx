"use client";

import { excluirCompeticao } from "@/app/competicoes/actions";
import { BotaoExcluir } from "@/components/form/botao-excluir";

export function BotaoExcluirCompeticao({ id, nome }: { id: string; nome: string }) {
  return (
    <BotaoExcluir
      acao={() => excluirCompeticao(id)}
      rotulo="Excluir competição"
      titulo={`Excluir ${nome}?`}
      descricao="Só dá para excluir uma competição sem jogos. Se ela tiver jogos, o sistema vai recusar."
    />
  );
}
