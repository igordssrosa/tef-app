"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import type { ResultadoAcao } from "@/app/elenco/actions";
import {
  POSICOES,
  ROTULO_POSICAO,
  VALORES_VAZIOS,
  membroSchema,
  type ValoresMembro,
} from "@/lib/membros/tipos";
import { Mensagem } from "@/components/mensagem";
import { SeletorFoto, type FotoEscolhida } from "@/components/membros/seletor-foto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Props = {
  /** Server Action que salva (criarMembro ou atualizarMembro com o id). */
  acao: (formData: FormData) => Promise<ResultadoAcao>;
  valoresIniciais?: ValoresMembro;
  fotoAtual?: string | null;
  /** Para onde volta o botão Cancelar. */
  voltarPara: string;
  /** Edição mostra o liga/desliga "Ativo". */
  edicao?: boolean;
};

const classeCampo = "h-11";

export function FormMembro({
  acao,
  valoresIniciais = VALORES_VAZIOS,
  fotoAtual = null,
  voltarPara,
  edicao = false,
}: Props) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresMembro>({
    resolver: zodResolver(membroSchema),
    defaultValues: valoresIniciais,
  });
  const [foto, setFoto] = useState<FotoEscolhida>({ tipo: "manter" });
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  // Campos que mudam o formulário na hora (mostrar/esconder seções).
  const [ehJogador, ehDiretor, apelido, nomeCompleto] = useWatch({
    control,
    name: ["eh_jogador", "eh_diretor", "apelido", "nome"],
  });
  const nome = apelido || nomeCompleto;

  const enviar = handleSubmit((valores) => {
    const formData = new FormData();
    formData.set("dados", JSON.stringify(valores));
    if (foto.tipo === "nova") formData.set("foto", foto.arquivo);
    if (foto.tipo === "remover") formData.set("remover_foto", "1");

    setErro(undefined);
    iniciar(async () => {
      // Se der certo, a ação redireciona para o perfil.
      const resultado = await acao(formData);
      if (resultado?.erro) setErro(resultado.erro);
    });
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
      <SeletorFoto urlAtual={fotoAtual} nome={nome} onChange={setFoto} />

      <Secao titulo="Identificação">
        <Campo id="nome" rotulo="Nome completo" erro={errors.nome?.message}>
          <Input id="nome" autoComplete="off" className={classeCampo} {...register("nome")} />
        </Campo>
        <Campo
          id="apelido"
          rotulo="Apelido"
          dica="É o nome que aparece no site."
          erro={errors.apelido?.message}
        >
          <Input id="apelido" autoComplete="off" className={classeCampo} {...register("apelido")} />
        </Campo>
      </Secao>

      <Secao titulo="No clube">
        <Liga controle={control} nome="eh_jogador" rotulo="É jogador" />
        {ehJogador && (
          <div className="grid grid-cols-2 gap-3 pl-1">
            <Campo id="posicao" rotulo="Posição" erro={errors.posicao?.message}>
              <select
                id="posicao"
                className={cn(
                  "w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm",
                  classeCampo,
                )}
                {...register("posicao")}
              >
                <option value="">Não definida</option>
                {POSICOES.map((p) => (
                  <option key={p} value={p}>
                    {ROTULO_POSICAO[p]}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo id="numero_camisa" rotulo="Número" erro={errors.numero_camisa?.message}>
              <Input
                id="numero_camisa"
                inputMode="numeric"
                maxLength={2}
                className={classeCampo}
                {...register("numero_camisa")}
              />
            </Campo>
          </div>
        )}

        <Liga controle={control} nome="eh_diretor" rotulo="É da diretoria" />
        {ehDiretor && (
          <Campo
            id="cargo_diretoria"
            rotulo="Cargo"
            dica="Ex.: Presidente, Tesoureiro."
            erro={errors.cargo_diretoria?.message}
          >
            <Input id="cargo_diretoria" className={classeCampo} {...register("cargo_diretoria")} />
          </Campo>
        )}
        {errors.eh_jogador?.message && (
          <p className="text-sm text-destructive">{errors.eh_jogador.message}</p>
        )}

        <Campo id="data_entrada" rotulo="No TEF desde" erro={errors.data_entrada?.message}>
          <Input id="data_entrada" type="date" className={classeCampo} {...register("data_entrada")} />
        </Campo>
        {edicao && (
          <Liga
            controle={control}
            nome="ativo"
            rotulo="Ativo"
            dica="Inativo sai das listas e do financeiro, mas o histórico continua."
          />
        )}
      </Secao>

      <Secao titulo="Dados pessoais" dica="Só a diretoria vê.">
        <Campo id="telefone" rotulo="Telefone (WhatsApp)" erro={errors.telefone?.message}>
          <Input
            id="telefone"
            type="tel"
            inputMode="tel"
            placeholder="(11) 91234-5678"
            className={classeCampo}
            {...register("telefone")}
          />
        </Campo>
        <Campo id="data_nascimento" rotulo="Data de nascimento" erro={errors.data_nascimento?.message}>
          <Input id="data_nascimento" type="date" className={classeCampo} {...register("data_nascimento")} />
        </Campo>
        <Liga controle={control} nome="isento_mensalidade" rotulo="Isento da mensalidade" />
        <Campo id="observacoes" rotulo="Observações" erro={errors.observacoes?.message}>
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

function Secao({
  titulo,
  dica,
  children,
}: {
  titulo: string;
  dica?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border p-4">
      <legend className="px-1 text-sm font-semibold">
        {titulo}
        {dica && <span className="ml-2 font-normal text-muted-foreground">{dica}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

function Campo({
  id,
  rotulo,
  dica,
  erro,
  children,
}: {
  id: string;
  rotulo: string;
  dica?: string;
  erro?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
      {erro ? (
        <p className="text-xs text-destructive">{erro}</p>
      ) : (
        dica && <p className="text-xs text-muted-foreground">{dica}</p>
      )}
    </div>
  );
}

type CampoLiga = "eh_jogador" | "eh_diretor" | "isento_mensalidade" | "ativo";

function Liga({
  controle,
  nome,
  rotulo,
  dica,
}: {
  controle: ReturnType<typeof useForm<ValoresMembro>>["control"];
  nome: CampoLiga;
  rotulo: string;
  dica?: string;
}) {
  return (
    <Controller
      control={controle}
      name={nome}
      render={({ field }) => (
        <label className="flex cursor-pointer items-center justify-between gap-4 py-1">
          <span className="flex flex-col">
            <span className="text-sm font-medium">{rotulo}</span>
            {dica && <span className="text-xs text-muted-foreground">{dica}</span>}
          </span>
          <Switch
            checked={field.value}
            onCheckedChange={(v) => field.onChange(v)}
            onBlur={field.onBlur}
          />
        </label>
      )}
    />
  );
}
