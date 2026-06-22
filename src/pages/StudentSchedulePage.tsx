import { PageShell } from "@/components/layout/PageShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import { useStudentAssignments } from "@/features/student";
import { StudentCountdown } from "@/features/student/components/StudentCountdown";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { StudentStatusBadge } from "@/features/student/components/StudentStatusBadge";
import { formatDate } from "@/lib/date";

export function StudentSchedulePage() {
  const { profile } = useAuth();
  const assignmentsQuery = useStudentAssignments(profile?.studentId);
  const assignments = assignmentsQuery.data ?? [];

  return (
    <PageShell title="Minha escala">
      {assignmentsQuery.isLoading ? <LoadingState /> : null}
      {assignmentsQuery.error ? (
        <StudentErrorState message={assignmentsQuery.error.message} />
      ) : null}
      {!assignmentsQuery.isLoading && assignments.length === 0 ? (
        <StudentEmptyState title="Você ainda não possui limpezas atribuídas." />
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {assignments.map((assignment) => (
          <Card key={assignment.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <CardTitle className="text-base">
                  {assignment.location?.name ?? "Local não informado"}
                </CardTitle>
                <StudentStatusBadge status={assignment.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {formatDate(assignment.assignedOn)}
              </p>
              {assignment.status === "scheduled" ? (
                <StudentCountdown date={assignment.assignedOn} />
              ) : null}
              {assignment.notes ? <p className="text-sm">{assignment.notes}</p> : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
