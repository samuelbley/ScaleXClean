import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useLatestScheduleAssignments } from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { useGenerateWeeklySchedule } from "@/features/schedules/hooks/use-generate-weekly-schedule";
import { formatDate } from "@/lib/date";

export function AdminSchedulesPage() {
  const [generatedScheduleId, setGeneratedScheduleId] = useState<string | null>(null);
  const generateSchedule = useGenerateWeeklySchedule();
  const scheduleQuery = useLatestScheduleAssignments();
  const assignments = scheduleQuery.data ?? [];
  const groupedByDate = assignments.reduce<Record<string, typeof assignments>>(
    (groups, assignment) => {
      groups[assignment.assignedOn] = groups[assignment.assignedOn] ?? [];
      groups[assignment.assignedOn].push(assignment);
      return groups;
    },
    {}
  );

  async function handleGenerateSchedule() {
    const scheduleId = await generateSchedule.mutateAsync({ force: true });
    setGeneratedScheduleId(scheduleId);
  }

  return (
    <PageShell title="Escala semanal">
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Gerar escala manualmente</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Regenera a próxima semana com 41 alunos e 4 locais aleatórios sem responsável.
          </p>
          <Button
            disabled={generateSchedule.isPending}
            onClick={handleGenerateSchedule}
            type="button"
          >
            {generateSchedule.isPending ? "Gerando..." : "Gerar escala"}
          </Button>
        </CardContent>
      </Card>

      {generatedScheduleId ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Escala gerada: {generatedScheduleId}
        </p>
      ) : null}

      {generateSchedule.error ? (
        <div className="mt-3">
          <AdminErrorState message={generateSchedule.error.message} />
        </div>
      ) : null}

      <div className="mt-8">
        {scheduleQuery.isLoading ? <LoadingState /> : null}
        {scheduleQuery.error ? (
          <AdminErrorState message={scheduleQuery.error.message} />
        ) : null}
        {!scheduleQuery.isLoading && assignments.length === 0 ? (
          <AdminEmptyState title="Nenhuma escala gerada ainda." />
        ) : null}

        <div className="grid gap-4 lg:grid-cols-5">
          {Object.entries(groupedByDate).map(([date, dayAssignments]) => (
            <Card key={date}>
              <CardHeader>
                <CardTitle className="text-base">{formatDate(date)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {dayAssignments.map((assignment) => (
                  <div className="rounded-lg border p-3" key={assignment.id}>
                    <p className="font-medium">{assignment.location?.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {assignment.student?.fullName ?? "Sem responsável"}
                    </p>
                    <div className="mt-2">
                      <AdminStatusBadge status={assignment.status} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
