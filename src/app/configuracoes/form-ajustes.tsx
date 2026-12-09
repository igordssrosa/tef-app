"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { salvarAjustes } from "./actions";
import { chamarAcao } from "./chamar-acao";
import { Campo, Secao, classeCampo } from "@/components/form/campos";
import { Mensagem } from "@/components/mensagem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Nome do time, valor da mensalidade e dia de vencimento. */
export function FormAjustes(props: {
  nome: string;
  valorMensalidade: number | null;
  diaVencimento: number | null;
}) {
  const [nome, setNome] = useState(props.nome);
  const [valor, setValor] = useState(props.valorMensalidade?.toFixed(2) ?? "");
  const [dia, setDia] = useState(props.diaVencimento?.toString() ?? "");
  const [salvando, iniciar] = useTransition();
  const [resultado, setResultado] = useState<{ erro?: string; ok?: string }>({});

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setResultado({});
    iniciar(async () => {
      setResultado(
        await chamarAcao(() =>
          salvarAjustes({
            nome,
            // Aceita "20,50" (vírgula) como no Brasil.
            valorMensalidade: valor.replace(",", "."),
            diaVencimento: dia,
          }),
        ),
      );
    });
  }

  return (
    <form onSubmit={salvar}>
      <Secao titulo="Clube e mensalidade">
        <Campo id="nome" rotulo="Nome do time">
          <Input
            id="nome"
            className={classeCampo}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={60}
            required
          />
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo id="valor" rotulo="Mensalidade (R$)" dica="Vale para as próximas geradas">
            <Input
              id="valor"
              className={classeCampo}
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="20,00"
              required
            />
          </Campo>
          <Campo id="dia" rotulo="Vence todo dia" dica="De 1 a 28">
            <Input
              id="dia"
              className={classeCampo}
              type="number"
              inputMode="numeric"
              min={1}
              max={28}
              value={dia}
              onChange={(e) => setDia(e.target.value)}
              required
            />
          </Campo>
        </div>
        <Mensagem erro={resultado.erro} ok={resultado.ok} />
        <Button type="submit" className="h-11" disabled={salvando}>
          {salvando ? <Loader2 className="animate-spin" /> : <Save />}
          Salvar
        </Button>
      </Secao>
    </form>
  );
}
