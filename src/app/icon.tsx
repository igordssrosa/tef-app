import { gerarIcone } from "@/lib/clube/icone";

/*
 * Ícones do app em dois tamanhos: /icon/192 e /icon/512.
 * São os tamanhos que o Android pede para instalar o app (ver manifest.ts).
 */
const TAMANHOS = [192, 512];

export function generateImageMetadata() {
  return TAMANHOS.map((lado) => ({
    id: String(lado),
    size: { width: lado, height: lado },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const lado = Number(await id);
  return gerarIcone(TAMANHOS.includes(lado) ? lado : 192);
}
