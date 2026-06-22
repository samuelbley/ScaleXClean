import { Badge } from "@/components/ui/badge";

type AdminStatusBadgeProps = {
  status: string;
};

const statusLabels: Record<string, string> = {
  scheduled: "Pendente",
  submitted: "Enviada",
  unassigned: "Sem responsável",
  completed: "Validada",
  missed: "Falta valida",
  excused: "Justificada",
  justification_denied: "Falta recusada",
  reassigned: "Remanejada",
  pending: "Pendente",
  approved: "Aprovada",
  denied: "Negada",
  available: "Disponível",
  accepted: "Aceito",
  expired: "Expirado",
  cancelled: "Cancelado",
  draft: "Rascunho",
  published: "Publicada",
};

export function AdminStatusBadge({ status }: AdminStatusBadgeProps) {
  const variant =
    status === "completed" || status === "approved" || status === "published"
      ? "success"
      : status === "missed" ||
          status === "justification_denied" ||
          status === "denied" ||
          status === "cancelled"
        ? "destructive"
        : status === "pending" || status === "scheduled"
          ? "warning"
          : "outline";

  return <Badge variant={variant}>{statusLabels[status] ?? status}</Badge>;
}
