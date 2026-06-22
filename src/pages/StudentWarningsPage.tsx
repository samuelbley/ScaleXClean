import { PageShell } from "@/components/layout/PageShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import { useStudentWarnings } from "@/features/student";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { formatDate, formatDateTime } from "@/lib/date";

export function StudentWarningsPage() {
  const { profile } = useAuth();
  const warningsQuery = useStudentWarnings(profile?.studentId);
  const warnings = warningsQuery.data ?? [];

  return (
    <PageShell title="Minhas advertências">
      {warningsQuery.isLoading ? <LoadingState /> : null}
      {warningsQuery.error ? (
        <StudentErrorState message={warningsQuery.error.message} />
      ) : null}
      {!warningsQuery.isLoading && warnings.length === 0 ? (
        <StudentEmptyState title="Nenhuma advertência registrada." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {warnings.map((warning) => (
          <Card key={warning.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {warning.assignment?.location?.name ?? "Advertência"}
                </CardTitle>
                <Badge
                  variant={
                    warning.severity === "high"
                      ? "destructive"
                      : warning.severity === "medium"
                        ? "warning"
                        : "outline"
                  }
                >
                  {warning.severity}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {warning.assignment ? (
                <p className="text-muted-foreground">
                  {formatDate(warning.assignment.assignedOn)}
                </p>
              ) : null}
              <p>{warning.reason}</p>
              <p className="text-xs text-muted-foreground">
                Emitida em {formatDateTime(warning.issuedAt)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
