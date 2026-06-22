import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import { useAdminJustifications, useReviewJustification } from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { formatDate, formatDateTime } from "@/lib/date";

export function AdminJustificationsPage() {
  const { profile } = useAuth();
  const justificationsQuery = useAdminJustifications();
  const reviewJustification = useReviewJustification();
  const justifications = justificationsQuery.data ?? [];

  return (
    <PageShell title="Justificativas">
      {justificationsQuery.isLoading ? <LoadingState /> : null}
      {justificationsQuery.error ? (
        <AdminErrorState message={justificationsQuery.error.message} />
      ) : null}
      {!justificationsQuery.isLoading && justifications.length === 0 ? (
        <AdminEmptyState title="Nenhuma justificativa enviada." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {justifications.map((justification) => (
          <Card key={justification.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {justification.student?.fullName ?? "Aluno não encontrado"}
                </CardTitle>
                <AdminStatusBadge status={justification.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {justification.assignment?.location?.name} ·{" "}
                {justification.assignment
                  ? formatDate(justification.assignment.assignedOn)
                  : "Sem limpeza vinculada"}
              </p>
              <p className="text-sm">{justification.reason}</p>
              <p className="text-xs text-muted-foreground">
                Enviada em {formatDateTime(justification.createdAt)}
              </p>
              {justification.status === "pending" ? (
                <div className="flex gap-2">
                  <Button
                    disabled={reviewJustification.isPending}
                    onClick={() =>
                      reviewJustification.mutate({
                        id: justification.id,
                        assignmentId: justification.assignment?.id ?? null,
                        approved: true,
                        reviewerId: profile?.id ?? null,
                      })
                    }
                    size="sm"
                    type="button"
                  >
                    Aprovar
                  </Button>
                  <Button
                    disabled={reviewJustification.isPending}
                    onClick={() =>
                      reviewJustification.mutate({
                        id: justification.id,
                        assignmentId: justification.assignment?.id ?? null,
                        approved: false,
                        reviewerId: profile?.id ?? null,
                      })
                    }
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Negar
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
