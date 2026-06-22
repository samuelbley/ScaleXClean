import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAdminVolunteerings } from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { formatDate } from "@/lib/date";

export function AdminVolunteeringsPage() {
  const volunteeringsQuery = useAdminVolunteerings();
  const volunteerings = volunteeringsQuery.data ?? [];

  return (
    <PageShell title="Voluntariados">
      {volunteeringsQuery.isLoading ? <LoadingState /> : null}
      {volunteeringsQuery.error ? (
        <AdminErrorState message={volunteeringsQuery.error.message} />
      ) : null}
      {!volunteeringsQuery.isLoading && volunteerings.length === 0 ? (
        <AdminEmptyState title="Nenhum voluntariado registrado." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {volunteerings.map((volunteering) => (
          <Card key={volunteering.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {volunteering.student?.fullName ?? "Aluno não encontrado"}
                </CardTitle>
                <AdminStatusBadge status={volunteering.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{formatDate(volunteering.volunteeredOn)}</p>
              <p className="text-muted-foreground">
                {volunteering.location?.name ?? "Local não informado"}
              </p>
              <p className="text-muted-foreground">
                {volunteering.notes ?? "Sem observações."}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
