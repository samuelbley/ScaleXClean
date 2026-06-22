import { Badge } from "@/components/ui/badge";

type StudentStatusBadgeProps = {
  status: string;
};

const labels: Record<string, string> = {
  scheduled: "Pendente",
  submitted: "Enviada",
  completed: "Validada",
  missed: "Falta valida",
  excused: "Justificada",
  justification_denied: "Falta recusada",
  pending: "Em análise",
  approved: "Aprovada",
  denied: "Negada",
  available: "Disponível",
  accepted: "Aceito",
  expired: "Expirado",
  cancelled: "Cancelado",
};

export function StudentStatusBadge({ status }: StudentStatusBadgeProps) {
  const variant =
    status === "completed" || status === "approved"
      ? "success"
      : status === "missed" ||
          status === "justification_denied" ||
          status === "denied" ||
          status === "cancelled"
        ? "destructive"
        : status === "scheduled" || status === "pending"
          ? "warning"
          : "outline";

  return <Badge variant={variant}>{labels[status] ?? status}</Badge>;
}
