import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import { useStudentHistory } from "@/features/student";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { StudentStatusBadge } from "@/features/student/components/StudentStatusBadge";
import { formatDate, formatDateTime } from "@/lib/date";

export function StudentHistoryPage() {
  const { profile } = useAuth();
  const historyQuery = useStudentHistory(profile?.studentId);
  const history = historyQuery.data ?? [];

  return (
    <PageShell title="Histórico">
      {historyQuery.isLoading ? <LoadingState /> : null}
      {historyQuery.error ? <StudentErrorState message={historyQuery.error.message} /> : null}
      {!historyQuery.isLoading && history.length === 0 ? (
        <StudentEmptyState title="Nenhuma limpeza enviada ainda." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {history.map((submission) => (
          <Card key={submission.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {submission.assignment?.location?.name ?? "Limpeza"}
                </CardTitle>
                {submission.assignment ? (
                  <StudentStatusBadge status={submission.assignment.status} />
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {submission.photos.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {submission.photos.map((photo, index) =>
                    photo.imageUrl ? (
                      <img
                        alt={`Foto enviada ${index + 1}`}
                        className="aspect-video w-full rounded-md border object-cover"
                        key={photo.id}
                        src={photo.imageUrl}
                      />
                    ) : null
                  )}
                </div>
              ) : submission.imageUrl ? (
                <img
                  alt="Foto enviada"
                  className="aspect-video w-full rounded-md border object-cover"
                  src={submission.imageUrl}
                />
              ) : null}
              {submission.assignment ? (
                <p className="text-muted-foreground">
                  {formatDate(submission.assignment.assignedOn)}
                </p>
              ) : null}
              <p>{submission.description}</p>
              <p className="text-xs text-muted-foreground">
                Enviada em {formatDateTime(submission.submittedAt)}
              </p>
              <p className="text-xs text-muted-foreground">
                Arquivo: {submission.imagePath}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
