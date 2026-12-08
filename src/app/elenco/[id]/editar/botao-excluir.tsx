"use client";

import { excluirMembro } from "@/app/elenco/actions";
import { BotaoExcluir as BotaoExcluirGenerico } from "@/components/form/botao-excluir";

/**
 * Exclusão definitiva do membro. O normal é DESATIVAR (liga/desliga
 * "Ativo" no formulário).
 */
export function BotaoExcluir({ id, nome }: { id: string; nome: string }) {
  return (
    <BotaoExcluirGenerico
      acao={() => excluirMembro(id)}
      rotulo="Excluir membro"
      titulo={`Excluir ${nome}?`}
      descricao='Isso apaga o cadastro e a foto para sempre. Se a pessoa só saiu do time, prefira desmarcar "Ativo": o histórico continua.'
    />
  );
}
