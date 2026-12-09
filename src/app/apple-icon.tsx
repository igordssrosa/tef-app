import { gerarIcone } from "@/lib/clube/icone";

// Ícone da tela inicial do iPhone ("Adicionar à Tela de Início").
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return gerarIcone(180);
}
