import { ROTULO_STATUS_COMPETICAO, type StatusCompeticao } from "@/lib/competicoes/tipos";
import { Badge } from "@/components/ui/badge";

export function BadgeStatusCompeticao({ status }: { status: StatusCompeticao }) {
  const variante =
    status === "em_andamento" ? "default" : status === "proxima" ? "secondary" : "outline";
  return <Badge variant={variante}>{ROTULO_STATUS_COMPETICAO[status]}</Badge>;
}
