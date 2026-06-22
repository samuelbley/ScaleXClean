import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import { useStudentAbsences } from "@/features/student";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { StudentStatusBadge } from "@/features/student/components/StudentStatusBadge";
import { formatDate } from "@/lib/date";

export function StudentAbsencesPage() {
  const { profile } = useAuth();
  const absencesQuery = useStudentAbsences(profile?.studentId);
  const absences = absencesQuery.data ?? [];

  return (
    <PageShell title="Minhas faltas">
      {absencesQuery.isLoading ? <LoadingState /> : null}
      {absencesQuery.error ? (
        <StudentErrorState message={absencesQuery.error.message} />
      ) : null}
      {!absencesQuery.isLoading && absences.length === 0 ? (
        <StudentEmptyState title="Nenhuma falta registrada." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {absences.map((absence) => (
          <Card key={absence.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {absence.location?.name ?? "Local não informado"}
                </CardTitle>
                <StudentStatusBadge status={absence.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{formatDate(absence.assignedOn)}</p>
              <p className="text-muted-foreground">
                {absence.notes ?? "Sem observações."}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
