"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { ImageIcon, Loader2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { FotoMembro } from "@/components/membros/foto-membro";
import { EscudoTime } from "@/components/escudo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Tamanho final da foto (quadrada). Suficiente para perfil e prévia. */
const LADO = 512;
/** Abaixo do limite de 1 MB das Server Actions (com folga para o resto do formulário). */
const TAMANHO_MAXIMO = 900 * 1024;
const ERRO_FORA_DO_QUADRO = "fora-do-quadro";

export type FotoEscolhida =
  | { tipo: "manter" }
  | { tipo: "nova"; arquivo: File }
  | { tipo: "remover" };

const TEXTOS = {
  foto: {
    escolher: "Escolher da galeria",
    trocar: "Trocar foto",
    remover: "Remover foto",
    titulo: "Ajustar foto",
    dica: "Arraste e use o zoom para enquadrar o rosto.",
    usar: "Usar foto",
  },
  escudo: {
    escolher: "Escolher escudo",
    trocar: "Trocar escudo",
    remover: "Remover escudo",
    titulo: "Ajustar escudo",
    dica: "Arraste e use o zoom. Pode afastar para o escudo caber inteiro.",
    usar: "Usar escudo",
  },
} as const;

/**
 * Escolher imagem → recortar em quadrado (arrastar e dar zoom) → comprimir
 * no próprio celular antes de enviar (WebP de ~512×512, poucos KB).
 * `variante="escudo"`: permite afastar além da imagem (o escudo cabe
 * inteiro, com fundo transparente) e mostra a prévia sem recorte redondo.
 */
export function SeletorFoto({
  urlAtual,
  nome,
  onChange,
  variante = "foto",
}: {
  urlAtual: string | null;
  nome: string;
  onChange: (foto: FotoEscolhida) => void;
  variante?: "foto" | "escudo";
}) {
  const textos = TEXTOS[variante];
  const ehEscudo = variante === "escudo";
  const inputRef = useRef<HTMLInputElement>(null);
  const [original, setOriginal] = useState<string | null>(null); // imagem sendo recortada
  const [preview, setPreview] = useState<string | null>(urlAtual);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Libera da memória as imagens temporárias (blob:) que não são mais usadas.
  useEffect(() => () => { if (original) URL.revokeObjectURL(original); }, [original]);
  useEffect(
    () => () => { if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview); },
    [preview],
  );

  function escolherArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (!arquivo.type.startsWith("image/")) {
      setErro("Escolha um arquivo de imagem.");
      return;
    }
    setErro(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setOriginal(URL.createObjectURL(arquivo));
  }

  async function confirmarRecorte() {
    if (!original || !area) return;
    setErro(null);
    setProcessando(true);
    try {
      const arquivo = await recortar(original, area, ehEscudo);
      setPreview(URL.createObjectURL(arquivo));
      onChange({ tipo: "nova", arquivo });
      setOriginal(null);
    } catch (e) {
      if (e instanceof Error && e.message === ERRO_FORA_DO_QUADRO) {
        // Mantém a janela aberta para a pessoa arrastar de volta.
        setErro("A imagem ficou fora do quadro. Arraste para enquadrar.");
        return;
      }
      setErro("Não foi possível processar a imagem. Tente outra foto.");
      setOriginal(null);
    } finally {
      setProcessando(false);
    }
  }

  function remover() {
    setPreview(null);
    onChange({ tipo: urlAtual ? "remover" : "manter" });
  }

  return (
    <div className="flex items-center gap-4">
      {ehEscudo ? (
        <span className="grid size-24 shrink-0 place-items-center rounded-2xl border bg-muted/40 p-3">
          <EscudoTime url={preview} nome={nome || "?"} className="size-full text-lg" />
        </span>
      ) : (
        <FotoMembro
          url={preview}
          nome={nome || "?"}
          sizes="96px"
          className="w-24 shrink-0 rounded-2xl"
        />
      )}
      <div className="flex flex-col gap-2">
        <input
          ref={inputRef}
          type="file"
          // Tipos exatos em vez de "image/*": no Android o celular abre só a
          // galeria/arquivos, sem a opção de câmera. (Não há atributo HTML que
          // proíba a câmera; "capture" faria o oposto, abriria só a câmera.)
          // O iPhone converte fotos HEIC para JPEG sozinho ao enviar.
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={escolherArquivo}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
        >
          <ImageIcon />
          {preview ? textos.trocar : textos.escolher}
        </Button>
        {preview && (
          <Button type="button" variant="ghost" size="sm" onClick={remover}>
            <Trash2 />
            {textos.remover}
          </Button>
        )}
        {erro && <p className="text-xs text-destructive">{erro}</p>}
      </div>

      <Dialog
        open={original !== null}
        onOpenChange={(aberto) => { if (!aberto && !processando) setOriginal(null); }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{textos.titulo}</DialogTitle>
            <DialogDescription>{textos.dica}</DialogDescription>
          </DialogHeader>
          <div
            className={cn(
              "relative aspect-square w-full overflow-hidden rounded-lg",
              ehEscudo ? "bg-muted" : "bg-black",
            )}
          >
            {original && (
              <Cropper
                image={original}
                crop={crop}
                zoom={zoom}
                aspect={1}
                minZoom={ehEscudo ? 0.4 : 1}
                restrictPosition={!ehEscudo}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setArea(pixels)}
              />
            )}
          </div>
          <input
            type="range"
            min={ehEscudo ? 0.4 : 1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="w-full accent-primary"
          />
          {erro && <p className="text-xs text-destructive">{erro}</p>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOriginal(null)}
              disabled={processando}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={confirmarRecorte} disabled={processando || !area}>
              {processando && <Loader2 className="animate-spin" />}
              {textos.usar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * Recorta a área escolhida, reduz para 512×512 e comprime.
 * `transparente`: o que ficar fora da imagem continua transparente
 * (escudo); se o navegador não gerar WebP, cai para PNG em vez de JPEG.
 */
async function recortar(src: string, area: Area, transparente: boolean): Promise<File> {
  const img = new Image();
  img.src = src;
  await img.decode();

  // A área pode passar da borda da imagem (escudo afastado). Recorta só a
  // parte que existe e calcula onde ela cai no quadrado: alguns
  // navegadores (Safari antigo) não desenham nada se a área sair da imagem.
  const x0 = Math.max(0, area.x);
  const y0 = Math.max(0, area.y);
  const x1 = Math.min(img.naturalWidth, area.x + area.width);
  const y1 = Math.min(img.naturalHeight, area.y + area.height);
  if (x1 <= x0 || y1 <= y0) throw new Error(ERRO_FORA_DO_QUADRO);

  // Tenta 512 px; se o arquivo passar do limite (PNG no iPhone, que não
  // gera WebP), tenta menor. Server Actions aceitam no máximo 1 MB.
  for (const lado of [LADO, 384, 256]) {
    const canvas = document.createElement("canvas");
    canvas.width = lado;
    canvas.height = lado;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível");
    ctx.imageSmoothingQuality = "high";
    const escala = lado / area.width;
    ctx.drawImage(
      img,
      x0, y0, x1 - x0, y1 - y0,
      (x0 - area.x) * escala, (y0 - area.y) * escala, (x1 - x0) * escala, (y1 - y0) * escala,
    );

    // WebP é o menor; navegadores que não geram WebP caem para JPEG
    // (ou PNG, para manter o fundo transparente do escudo).
    let blob = await paraBlob(canvas, "image/webp", 0.85);
    if (!blob || blob.type !== "image/webp") {
      blob = await paraBlob(canvas, transparente ? "image/png" : "image/jpeg", 0.85);
    }
    if (!blob) throw new Error("Falha ao comprimir");
    if (blob.size > TAMANHO_MAXIMO && lado !== 256) continue;
    const extensao = { "image/webp": "webp", "image/png": "png" }[blob.type] ?? "jpg";
    return new File([blob], `foto.${extensao}`, { type: blob.type });
  }
  throw new Error("Falha ao comprimir");
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string, qualidade: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, qualidade));
}
