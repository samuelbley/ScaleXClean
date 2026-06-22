import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAdminAbsences } from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { formatDate } from "@/lib/date";

export function AdminAbsencesPage() {
  const absencesQuery = useAdminAbsences();
  const absences = absencesQuery.data ?? [];

  return (
    <PageShell title="Faltas">
      {absencesQuery.isLoading ? <LoadingState /> : null}
      {absencesQuery.error ? <AdminErrorState message={absencesQuery.error.message} /> : null}
      {!absencesQuery.isLoading && absences.length === 0 ? (
        <AdminEmptyState title="Nenhuma falta registrada." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {absences.map((absence) => (
          <Card key={absence.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {absence.student?.fullName ?? "Aluno nao encontrado"}
                </CardTitle>
                <AdminStatusBadge status={absence.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{formatDate(absence.assignedOn)}</p>
              <p className="text-muted-foreground">
                {absence.location?.name ?? "Local nao informado"}
              </p>
              <p className="text-muted-foreground">
                {absence.reason ?? "Sem motivo informado."}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
