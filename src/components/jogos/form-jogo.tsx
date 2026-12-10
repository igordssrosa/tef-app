"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import type { ResultadoAcao } from "@/app/jogos/actions";
import type { Competicao } from "@/lib/competicoes/tipos";
import {
  MANDOS,
  ROTULO_MANDO,
  ROTULO_STATUS_JOGO,
  ROTULO_TIPO_JOGO,
  STATUS_JOGO,
  TIPOS_JOGO,
  jogoSchema,
  type Adversario,
  type ValoresJogo,
} from "@/lib/jogos/tipos";
import { Mensagem } from "@/components/mensagem";
import { Campo, Secao, classeCampo, classeSelect } from "@/components/form/campos";
import { SeletorAdversario } from "@/components/jogos/seletor-adversario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Props = {
  /** Server Action que salva (criarJogo ou atualizarJogo com o id). */
  acao: (valores: ValoresJogo) => Promise<ResultadoAcao>;
  valoresIniciais: ValoresJogo;
  adversarios: Adversario[];
  competicoes: Pick<Competicao, "id" | "nome" | "temporada">[];
  voltarPara: string;
};

export function FormJogo({
  acao,
  valoresIniciais,
  adversarios: adversariosIniciais,
  competicoes,
  voltarPara,
}: Props) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresJogo>({
    resolver: zodResolver(jogoSchema),
    defaultValues: valoresIniciais,
  });
  // Adversários cadastrados agora entram na lista sem recarregar a página.
  const [adversarios, setAdversarios] = useState(adversariosIniciais);
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  // Campos que mostram/escondem partes do formulário.
  const [tipo, status, golsPro, golsContra, tevePenaltis] = useWatch({
    control,
    name: ["tipo", "status", "gols_pro", "gols_contra", "teve_penaltis"],
  });
  const realizado = status === "realizado";
  const empate = golsPro !== "" && golsPro === golsContra;

  const enviar = handleSubmit((valores) => {
    setErro(undefined);
    iniciar(async () => {
      // Se der certo, a ação redireciona para o jogo.
      const resultado = await acao(valores);
      if (resultado?.erro) setErro(resultado.erro);
    });
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <Secao titulo="Confronto">
        <Campo id="adversario_id" rotulo="Adversário" erro={errors.adversario_id?.message}>
          <Controller
            control={control}
            name="adversario_id"
            render={({ field }) => (
              <SeletorAdversario
                id="adversario_id"
                adversarios={adversarios}
                valor={field.value}
                onChange={field.onChange}
                onCriado={(a) =>
                  setAdversarios((lista) =>
                    [...lista, a].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR")),
                  )
                }
                invalido={!!errors.adversario_id}
              />
            )}
          />
        </Campo>

        <Campo id="tipo" rotulo="Tipo de jogo">
          <Controller
            control={control}
            name="tipo"
            render={({ field }) => (
              <div id="tipo" role="radiogroup" className="grid grid-cols-2 gap-2">
                {TIPOS_JOGO.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={field.value === t}
                    onClick={() => field.onChange(t)}
                    className={cn(
                      "rounded-lg border text-sm font-medium transition-colors",
                      classeCampo,
                      field.value === t
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    {ROTULO_TIPO_JOGO[t]}
                  </button>
                ))}
              </div>
            )}
          />
        </Campo>

        {tipo === "oficial" && (
          <>
            <Campo
              id="competicao_id"
              rotulo="Competição"
              dica={competicoes.length === 0 ? "Cadastre a competição antes em Competições." : undefined}
              erro={errors.competicao_id?.message}
            >
              <select
                id="competicao_id"
                className={classeSelect}
                aria-invalid={!!errors.competicao_id || undefined}
                {...register("competicao_id")}
              >
                <option value="">Escolha…</option>
                {competicoes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({c.temporada})
                  </option>
                ))}
              </select>
            </Campo>
            <Campo
              id="fase"
              rotulo="Fase"
              dica="Ex.: Rodada 3, Quartas de final."
              erro={errors.fase?.message}
            >
              <Input id="fase" className={classeCampo} {...register("fase")} />
            </Campo>
          </>
        )}
      </Secao>

      <Secao titulo="Quando e onde">
        <div className="grid grid-cols-2 gap-3">
          <Campo id="data" rotulo="Data" erro={errors.data?.message}>
            <Input id="data" type="date" className={classeCampo} {...register("data")} />
          </Campo>
          <Campo id="horario" rotulo="Horário" erro={errors.horario?.message}>
            <Input id="horario" type="time" className={classeCampo} {...register("horario")} />
          </Campo>
        </div>
        <Campo id="local" rotulo="Local" dica="Campo, quadra ou endereço." erro={errors.local?.message}>
          <Input id="local" className={classeCampo} {...register("local")} />
        </Campo>
        <Campo id="mando" rotulo="Mando" erro={errors.mando?.message}>
          <select id="mando" className={classeSelect} {...register("mando")}>
            <option value="">Não informado</option>
            {MANDOS.map((m) => (
              <option key={m} value={m}>
                {ROTULO_MANDO[m]}
              </option>
            ))}
          </select>
        </Campo>
      </Secao>

      <Secao titulo="Resultado">
        <Campo id="status" rotulo="Situação" erro={errors.status?.message}>
          <select id="status" className={classeSelect} {...register("status")}>
            {STATUS_JOGO.map((s) => (
              <option key={s} value={s}>
                {ROTULO_STATUS_JOGO[s]}
              </option>
            ))}
          </select>
        </Campo>

        {realizado && (
          <>
            <Placar
              rotulo="Placar (tempo normal)"
              ids={["gols_pro", "gols_contra"]}
              registrar={register}
              erro={errors.gols_pro?.message ?? errors.gols_contra?.message}
            />

            {empate && (
              <Controller
                control={control}
                name="teve_penaltis"
                render={({ field }) => (
                  <label className="flex cursor-pointer items-center justify-between gap-4 py-1">
                    <span className="flex flex-col">
                      <span className="text-sm font-medium">Teve disputa de pênaltis</span>
                      <span className="text-xs text-muted-foreground">
                        Nas estatísticas o jogo continua sendo empate.
                      </span>
                    </span>
                    <Switch checked={field.value} onCheckedChange={(v) => field.onChange(v)} />
                  </label>
                )}
              />
            )}
            {empate && tevePenaltis && (
              <Placar
                rotulo="Pênaltis"
                ids={["penaltis_pro", "penaltis_contra"]}
                registrar={register}
                erro={errors.penaltis_pro?.message ?? errors.penaltis_contra?.message}
              />
            )}
            {errors.teve_penaltis?.message && (
              <p className="text-xs text-destructive">{errors.teve_penaltis.message}</p>
            )}
          </>
        )}
        {(status === "wo_vitoria" || status === "wo_derrota") && (
          <p className="text-xs text-muted-foreground">
            W.O. conta como {status === "wo_vitoria" ? "vitória" : "derrota"}, sem gols.
          </p>
        )}
      </Secao>

      <Secao titulo="Observações internas" dica="Só a diretoria vê.">
        <Textarea
          id="observacoes_internas"
          aria-label="Observações internas"
          rows={3}
          {...register("observacoes_internas")}
        />
        {errors.observacoes_internas?.message && (
          <p className="text-xs text-destructive">{errors.observacoes_internas.message}</p>
        )}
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

/** "TEF [ 2 ] x [ 1 ] Adversário", com teclado numérico no celular. */
function Placar({
  rotulo,
  ids,
  registrar,
  erro,
}: {
  rotulo: string;
  ids: ["gols_pro", "gols_contra"] | ["penaltis_pro", "penaltis_contra"];
  registrar: ReturnType<typeof useForm<ValoresJogo>>["register"];
  erro?: string;
}) {
  const [pro, contra] = ids;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{rotulo}</span>
      <div className="flex items-center gap-3">
        <label htmlFor={pro} className="text-sm font-semibold">
          TEF
        </label>
        <Input
          id={pro}
          inputMode="numeric"
          maxLength={2}
          className="h-12 w-16 text-center text-2xl font-light tabular-nums md:text-2xl"
          {...registrar(pro)}
        />
        <span className="text-muted-foreground">x</span>
        <Input
          id={contra}
          inputMode="numeric"
          maxLength={2}
          aria-label={`${rotulo}: adversário`}
          className="h-12 w-16 text-center text-2xl font-light tabular-nums md:text-2xl"
          {...registrar(contra)}
        />
        <span className="text-sm text-muted-foreground">Adversário</span>
      </div>
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
