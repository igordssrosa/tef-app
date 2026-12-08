"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import type { ResultadoAcao } from "@/app/competicoes/actions";
import {
  ROTULO_STATUS_COMPETICAO,
  ROTULO_TIPO_COMPETICAO,
  STATUS_COMPETICAO,
  TIPOS_COMPETICAO,
  competicaoSchema,
  type ValoresCompeticao,
} from "@/lib/competicoes/tipos";
import { Mensagem } from "@/components/mensagem";
import { Campo, Secao, classeCampo, classeSelect } from "@/components/form/campos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  acao: (valores: ValoresCompeticao) => Promise<ResultadoAcao>;
  valoresIniciais: ValoresCompeticao;
  voltarPara: string;
};

export function FormCompeticao({ acao, valoresIniciais, voltarPara }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresCompeticao>({
    resolver: zodResolver(competicaoSchema),
    defaultValues: valoresIniciais,
  });
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  const enviar = handleSubmit((valores) => {
    setErro(undefined);
    iniciar(async () => {
      const resultado = await acao(valores); // se der certo, redireciona
      if (resultado?.erro) setErro(resultado.erro);
    });
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <Secao titulo="Competição">
        <Campo id="nome" rotulo="Nome" dica="Ex.: Copa Várzea 2026." erro={errors.nome?.message}>
          <Input id="nome" autoComplete="off" className={classeCampo} {...register("nome")} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="temporada" rotulo="Temporada (ano)" erro={errors.temporada?.message}>
            <Input
              id="temporada"
              inputMode="numeric"
              maxLength={4}
              className={classeCampo}
              {...register("temporada")}
            />
          </Campo>
          <Campo id="tipo" rotulo="Tipo" erro={errors.tipo?.message}>
            <select id="tipo" className={classeSelect} {...register("tipo")}>
              <option value="">Não informado</option>
              {TIPOS_COMPETICAO.map((t) => (
                <option key={t} value={t}>
                  {ROTULO_TIPO_COMPETICAO[t]}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <Campo id="organizador" rotulo="Organizador" erro={errors.organizador?.message}>
          <Input id="organizador" className={classeCampo} {...register("organizador")} />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo id="data_inicio" rotulo="Início" erro={errors.data_inicio?.message}>
            <Input id="data_inicio" type="date" className={classeCampo} {...register("data_inicio")} />
          </Campo>
          <Campo id="data_fim" rotulo="Fim" erro={errors.data_fim?.message}>
            <Input id="data_fim" type="date" className={classeCampo} {...register("data_fim")} />
          </Campo>
        </div>
      </Secao>

      <Secao titulo="Situação">
        <Campo id="status" rotulo="Status" erro={errors.status?.message}>
          <select id="status" className={classeSelect} {...register("status")}>
            {STATUS_COMPETICAO.map((s) => (
              <option key={s} value={s}>
                {ROTULO_STATUS_COMPETICAO[s]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo
          id="colocacao_final"
          rotulo="Colocação final"
          dica="Ex.: Campeão, Vice, Quartas de final."
          erro={errors.colocacao_final?.message}
        >
          <Input id="colocacao_final" className={classeCampo} {...register("colocacao_final")} />
        </Campo>
        <Campo
          id="observacoes"
          rotulo="Observações"
          dica="Aparecem no site para todos."
          erro={errors.observacoes?.message}
        >
          <Textarea id="observacoes" rows={3} {...register("observacoes")} />
        </Campo>
      </Secao>

      <Mensagem erro={erro} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          size="lg"
          className="h-11"
          nativeButton={false}
          render={<Link href={voltarPara} />}
        >
          Cancelar
        </Button>
        <Button type="submit" size="lg" className="h-11 sm:min-w-32" disabled={salvando}>
          {salvando && <Loader2 className="animate-spin" />}
          Salvar
        </Button>
      </div>
    </form>
  );
}
