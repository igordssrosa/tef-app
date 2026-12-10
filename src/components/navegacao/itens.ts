import {
  BarChart3,
  CalendarDays,
  House,
  Settings,
  Shield,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type ItemNav = { href: string; rotulo: string; icone: LucideIcon };

/** Itens principais: aparecem na barra inferior (celular) e no menu lateral. */
export const ITENS_PRINCIPAIS: ItemNav[] = [
  { href: "/", rotulo: "Início", icone: House },
  { href: "/jogos", rotulo: "Jogos", icone: CalendarDays },
  { href: "/elenco", rotulo: "Elenco", icone: Users },
  { href: "/estatisticas", rotulo: "Estatísticas", icone: BarChart3 },
];

/** Itens públicos secundários (no celular ficam dentro de "Mais"). */
export const ITENS_SECUNDARIOS: ItemNav[] = [
  { href: "/competicoes", rotulo: "Competições", icone: Trophy },
  { href: "/adversarios", rotulo: "Adversários", icone: Shield },
];

export const ITEM_FINANCEIRO: ItemNav = {
  href: "/financeiro",
  rotulo: "Financeiro",
  icone: Wallet,
};

export const ITEM_CONFIGURACOES: ItemNav = {
  href: "/configuracoes",
  rotulo: "Configurações",
  icone: Settings,
};

export function estaAtivo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
