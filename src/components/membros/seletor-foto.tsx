"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { ImageIcon, Loader2, Trash2 } from "lucide-react";
import { FotoMembro } from "@/components/membros/foto-membro";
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

export type FotoEscolhida =
  | { tipo: "manter" }
  | { tipo: "nova"; arquivo: File }
  | { tipo: "remover" };

/**
 * Escolher foto → recortar em quadrado (arrastar e dar zoom) → comprimir
 * no próprio celular antes de enviar (WebP de ~512×512, poucos KB).
 */
export function SeletorFoto({
  urlAtual,
  nome,
  onChange,
}: {
  urlAtual: string | null;
  nome: string;
  onChange: (foto: FotoEscolhida) => void;
}) {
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
    setProcessando(true);
    try {
      const arquivo = await recortar(original, area);
      setPreview(URL.createObjectURL(arquivo));
      onChange({ tipo: "nova", arquivo });
      setOriginal(null);
    } catch {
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
      <FotoMembro
        url={preview}
        nome={nome || "?"}
        sizes="96px"
        className="w-24 shrink-0 rounded-2xl"
      />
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
          {preview ? "Trocar foto" : "Escolher da galeria"}
        </Button>
        {preview && (
          <Button type="button" variant="ghost" size="sm" onClick={remover}>
            <Trash2 />
            Remover foto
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
            <DialogTitle>Ajustar foto</DialogTitle>
            <DialogDescription>
              Arraste e use o zoom para enquadrar o rosto.
            </DialogDescription>
          </DialogHeader>
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-black">
            {original && (
              <Cropper
                image={original}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setArea(pixels)}
              />
            )}
          </div>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="w-full accent-primary"
          />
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
              Usar foto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Recorta a área escolhida, reduz para 512×512 e comprime. */
async function recortar(src: string, area: Area): Promise<File> {
  const img = new Image();
  img.src = src;
  await img.decode();

  const canvas = document.createElement("canvas");
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, LADO, LADO);

  // WebP é o menor; navegadores que não geram WebP caem para JPEG.
  let blob = await paraBlob(canvas, "image/webp", 0.85);
  if (!blob || blob.type !== "image/webp") {
    blob = await paraBlob(canvas, "image/jpeg", 0.85);
  }
  if (!blob) throw new Error("Falha ao comprimir");
  const extensao = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], `foto.${extensao}`, { type: blob.type });
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string, qualidade: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, qualidade));
}
