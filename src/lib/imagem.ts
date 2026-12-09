/**
 * Reduz e comprime uma foto NO NAVEGADOR antes de enviar (só roda no
 * cliente: usa <canvas>). Foto de recibo do celular tem 3 a 8 MB; depois
 * daqui fica com uns 200 a 500 KB e o texto continua legível.
 *
 * - Lado maior com no máximo `ladoMaximo` pixels.
 * - WebP (o menor); navegador que não gera WebP cai para JPEG.
 * - Se ainda passar de `limiteBytes`, baixa a qualidade aos poucos.
 */
export async function comprimirImagem(
  arquivo: File,
  { ladoMaximo = 1600, limiteBytes = 900 * 1024 } = {},
): Promise<File> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();

    const escala = Math.min(1, ladoMaximo / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * escala);
    canvas.height = Math.round(img.naturalHeight * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas indisponível");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const qualidade of [0.82, 0.7, 0.55, 0.4]) {
      let blob = await paraBlob(canvas, "image/webp", qualidade);
      if (!blob || blob.type !== "image/webp") blob = await paraBlob(canvas, "image/jpeg", qualidade);
      if (!blob) throw new Error("Falha ao comprimir");
      if (blob.size <= limiteBytes) {
        const extensao = blob.type === "image/webp" ? "webp" : "jpg";
        return new File([blob], `comprovante.${extensao}`, { type: blob.type });
      }
    }
    throw new Error("Imagem grande demais mesmo comprimida");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function paraBlob(canvas: HTMLCanvasElement, tipo: string, qualidade: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, qualidade));
}
