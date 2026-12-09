"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, Camera, ExternalLink, Loader2, Trash2, X } from "lucide-react";
import { excluirLancamento, salvarLancamento } from "@/app/financeiro/caixa-actions";
import {
  CATEGORIAS_DO_TIPO,
  ROTULO_CATEGORIA,
  lancamentoSchema,
  valoresIniciais,
  type Lancamento,
  type TipoLancamento,
  type ValoresLancamento,
} from "@/lib/caixa/tipos";
import { hojeNoBrasil } from "@/lib/datas";
import { comprimirImagem } from "@/lib/imagem";
import { Mensagem } from "@/components/mensagem";
import { Campo, classeCampo, classeSelect } from "@/components/form/campos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type OpcaoJogo = { id: string; rotulo: string };

/** Foto do comprovante: manter a atual, trocar por uma nova ou remover. */
type Foto = { tipo: "manter" } | { tipo: "nova"; arquivo: File } | { tipo: "remover" };

/**
 * Novo lançamento (lancamento = null) ou editar um existente.
 * Fecha sozinho quando salva (onPronto).
 */
export function FormLancamento({
  lancamento,
  jogos,
  onPronto,
}: {
  lancamento: Lancamento | null;
  jogos: OpcaoJogo[];
  onPronto: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ValoresLancamento>({
    resolver: zodResolver(lancamentoSchema),
    defaultValues: valoresIniciais(lancamento),
  });
  const tipo = useWatch({ control, name: "tipo" });
  const [foto, setFoto] = useState<Foto>({ tipo: "manter" });
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  // O id do lançamento novo nasce aqui: se "Lançar" for tocado duas vezes,
  // o segundo envio tem o mesmo id e o banco recusa (não duplica).
  const [novoId] = useState(() => crypto.randomUUID());

  // Trocou entrada ↔ saída: se a categoria não existe no outro tipo, usa a primeira.
  function escolherTipo(novo: TipoLancamento) {
    setValue("tipo", novo);
    if (!CATEGORIAS_DO_TIPO[novo].includes(getValues("categoria"))) {
      setValue("categoria", CATEGORIAS_DO_TIPO[novo][0]);
    }
  }

  function executar(acao: () => Promise<{ erro: string } | undefined>) {
    setErro(undefined);
    iniciar(async () => {
      try {
        const r = await acao();
        if (r?.erro) setErro(r.erro);
        else onPronto();
      } catch (e) {
        // Redirecionamento (ex.: sessão expirou → /login) é do Next: deixa passar.
        const digest = (e as { digest?: unknown } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
        console.error("[caixa]", e);
        setErro("Sem conexão com o servidor. Confira a internet e tente de novo.");
      }
    });
  }

  const enviar = handleSubmit((valores) => {
    const dados = new FormData();
    dados.set("dados", JSON.stringify(valores));
    if (foto.tipo === "nova") dados.set("comprovante", foto.arquivo);
    if (foto.tipo === "remover") dados.set("remover_comprovante", "1");
    executar(() => salvarLancamento(lancamento?.id ?? novoId, !lancamento, dados));
  });

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      {/* Entrada ou saída: dois botões grandes. */}
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo">
        <BotaoTipo ativo={tipo === "saida"} onClick={() => escolherTipo("saida")} cor="saida">
          <ArrowUpRight />
          Saída
        </BotaoTipo>
        <BotaoTipo ativo={tipo === "entrada"} onClick={() => escolherTipo("entrada")} cor="entrada">
          <ArrowDownLeft />
          Entrada
        </BotaoTipo>
      </div>

      <Campo id="valor" rotulo="Valor (R$)" erro={errors.valor?.message}>
        <Input
          id="valor"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          className={cn(classeCampo, "text-lg font-semibold tabular-nums")}
          aria-invalid={!!errors.valor}
          {...register("valor")}
        />
      </Campo>

      <Controller
        control={control}
        name="categoria"
        render={({ field }) => (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Categoria</legend>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIAS_DO_TIPO[tipo].map((c) => (
                <Button
                  key={c}
                  type="button"
                  size="sm"
                  variant={field.value === c ? "default" : "outline"}
                  className="h-9 rounded-full"
                  aria-pressed={field.value === c}
                  onClick={() => field.onChange(c)}
                >
                  {ROTULO_CATEGORIA[c]}
                </Button>
              ))}
            </div>
            {errors.categoria && <p className="text-xs text-destructive">{errors.categoria.message}</p>}
          </fieldset>
        )}
      />

      <div className="grid grid-cols-2 gap-3">
        <Campo id="data" rotulo="Data" erro={errors.data?.message}>
          <Input
            id="data"
            type="date"
            max={hojeNoBrasil()}
            className={classeCampo}
            aria-invalid={!!errors.data}
            {...register("data")}
          />
        </Campo>
        <Campo id="jogo_id" rotulo="Jogo (opcional)" erro={errors.jogo_id?.message}>
          <select id="jogo_id" className={classeSelect} {...register("jogo_id")}>
            <option value="">Nenhum</option>
            {jogos.map((j) => (
              <option key={j.id} value={j.id}>
                {j.rotulo}
              </option>
            ))}
          </select>
        </Campo>
      </div>

      <Campo id="descricao" rotulo="Descrição (opcional)" erro={errors.descricao?.message}>
        <Input
          id="descricao"
          placeholder={tipo === "saida" ? "Ex.: aluguel do campo" : "Ex.: patrocínio da padaria"}
          maxLength={200}
          className={classeCampo}
          {...register("descricao")}
        />
      </Campo>

      <SeletorComprovante
        urlAtual={lancamento?.comprovante_url ?? null}
        temAtual={!!lancamento?.comprovante_path}
        foto={foto}
        onChange={setFoto}
      />

      <Mensagem erro={erro} />

      <Button type="submit" className="h-12 text-base" disabled={salvando || isSubmitting}>
        {salvando && <Loader2 className="animate-spin" />}
        {lancamento ? "Salvar alterações" : "Lançar"}
      </Button>

      {lancamento &&
        (confirmarExclusao ? (
          <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
            <p className="text-sm">Apagar este lançamento? Não dá para desfazer.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                className={classeCampo}
                disabled={salvando}
                onClick={() => setConfirmarExclusao(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                className={classeCampo}
                disabled={salvando}
                onClick={() => executar(() => excluirLancamento(lancamento.id))}
              >
                Apagar
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            variant="ghost"
            className={cn(classeCampo, "text-destructive")}
            onClick={() => setConfirmarExclusao(true)}
          >
            <Trash2 />
            Excluir lançamento
          </Button>
        ))}
    </form>
  );
}

function BotaoTipo({
  ativo,
  cor,
  onClick,
  children,
}: {
  ativo: boolean;
  cor: "entrada" | "saida";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={ativo}
      onClick={onClick}
      className={cn(
        "flex h-12 items-center justify-center gap-2 rounded-lg border text-base font-semibold transition-colors [&_svg]:size-5",
        !ativo && "text-muted-foreground hover:bg-muted/50",
        ativo && cor === "saida" && "border-destructive bg-destructive/10 text-destructive",
        ativo && cor === "entrada" && "border-sucesso bg-sucesso/10 text-sucesso",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Foto do comprovante (opcional). Aqui a câmera pode abrir: é o jeito
 * mais rápido de fotografar o recibo. A foto é reduzida no celular antes
 * de enviar.
 */
function SeletorComprovante({
  urlAtual,
  temAtual,
  foto,
  onChange,
}: {
  urlAtual: string | null;
  temAtual: boolean;
  foto: Foto;
  onChange: (f: Foto) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string>();

  // Libera da memória a prévia temporária (blob:) que não é mais usada.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) return setErro("Escolha uma foto.");
    setErro(undefined);
    setProcessando(true);
    try {
      const comprimido = await comprimirImagem(arquivo);
      setPreview(URL.createObjectURL(comprimido));
      onChange({ tipo: "nova", arquivo: comprimido });
    } catch {
      setErro("Não foi possível usar esta foto. Tente outra.");
    } finally {
      setProcessando(false);
    }
  }

  function remover() {
    setPreview(null);
    onChange(temAtual ? { tipo: "remover" } : { tipo: "manter" });
  }

  const mostrando = foto.tipo === "nova" ? preview : foto.tipo === "manter" && temAtual ? urlAtual : null;
  const temFoto = foto.tipo === "nova" || (foto.tipo === "manter" && temAtual);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">Comprovante (opcional)</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={escolher}
      />
      {temFoto ? (
        <div className="flex items-center gap-3 rounded-lg border p-2">
          {mostrando ? (
            // Link temporário do Supabase ou prévia local (blob:): <img> simples.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mostrando} alt="Comprovante" className="size-16 shrink-0 rounded-md object-cover" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-md bg-muted text-xs text-muted-foreground">
              Foto
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            {foto.tipo === "manter" && urlAtual && (
              <a
                href={urlAtual}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-primary hover:underline"
              >
                <ExternalLink className="size-3.5" />
                Ver em tamanho grande
              </a>
            )}
            <div className="flex gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={processando}
                onClick={() => inputRef.current?.click()}
              >
                {processando && <Loader2 className="animate-spin" />}
                Trocar
              </Button>
              <Button type="button" variant="ghost" size="sm" disabled={processando} onClick={remover}>
                <X />
                Remover
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className={classeCampo}
          disabled={processando}
          onClick={() => inputRef.current?.click()}
        >
          {processando ? <Loader2 className="animate-spin" /> : <Camera />}
          {processando ? "Preparando a foto..." : "Anexar foto do recibo"}
        </Button>
      )}
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
