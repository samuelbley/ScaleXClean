import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAdminWarnings } from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/date";

export function AdminWarningsPage() {
  const warningsQuery = useAdminWarnings();
  const warnings = warningsQuery.data ?? [];

  return (
    <PageShell title="Advertências">
      {warningsQuery.isLoading ? <LoadingState /> : null}
      {warningsQuery.error ? <AdminErrorState message={warningsQuery.error.message} /> : null}
      {!warningsQuery.isLoading && warnings.length === 0 ? (
        <AdminEmptyState title="Nenhuma advertência registrada." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {warnings.map((warning) => (
          <Card key={warning.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {warning.student?.fullName ?? "Aluno não encontrado"}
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
              <p>{warning.reason}</p>
              {warning.assignment ? (
                <p className="text-muted-foreground">
                  {warning.assignment.location?.name} ·{" "}
                  {formatDate(warning.assignment.assignedOn)}
                </p>
              ) : null}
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
