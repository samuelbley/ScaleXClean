import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/shared/LoadingState";
import {
  useAdminLocations,
  useAdminSchedules,
  useAdminStudents,
  useCancelSchedule,
  useRegenerateAssignment,
  useRegenerateDay,
  useScheduleAssignments,
  useUpdateAssignment,
} from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { useGenerateWeeklySchedule } from "@/features/schedules/hooks/use-generate-weekly-schedule";
import { formatDate } from "@/lib/date";

export function AdminSchedulesPage() {
  const [generatedScheduleId, setGeneratedScheduleId] = useState<string | null>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { studentId: string; locationId: string; assignedOn: string }>
  >({});
  const generateSchedule = useGenerateWeeklySchedule();
  const schedulesQuery = useAdminSchedules();
  const scheduleQuery = useScheduleAssignments(selectedScheduleId);
  const studentsQuery = useAdminStudents();
  const locationsQuery = useAdminLocations();
  const updateAssignment = useUpdateAssignment();
  const cancelSchedule = useCancelSchedule();
  const regenerateAssignment = useRegenerateAssignment();
  const regenerateDay = useRegenerateDay();
  const assignments = scheduleQuery.data ?? [];
  const activeScheduleId = selectedScheduleId ?? assignments[0]?.schedule?.id ?? null;
  const filteredAssignments = assignments.filter((assignment) => {
    const term = studentSearch.trim().toLowerCase();
    if (!term) return true;
    return assignment.student?.fullName.toLowerCase().includes(term);
  });
  const groupedByDate = filteredAssignments.reduce<Record<string, typeof assignments>>(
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
    setSelectedScheduleId(scheduleId);
  }

  function getDraft(assignment: (typeof assignments)[number]) {
    return (
      drafts[assignment.id] ?? {
        studentId: assignment.student?.id ?? "",
        locationId: assignment.location?.id ?? "",
        assignedOn: assignment.assignedOn,
      }
    );
  }

  function updateDraft(
    assignmentId: string,
    assignment: (typeof assignments)[number],
    key: "studentId" | "locationId" | "assignedOn",
    value: string
  ) {
    const current = getDraft(assignment);
    setDrafts((draftState) => ({
      ...draftState,
      [assignmentId]: {
        ...current,
        [key]: value,
      },
    }));
  }

  return (
    <PageShell title="Escala semanal">
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Gerar escala manualmente</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <p className="text-sm text-muted-foreground">
            Gera uma nova escala para a proxima semana, mantendo as escalas anteriores
            no historico.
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

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Pesquisar e administrar escalas</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <select
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            onChange={(event) => setSelectedScheduleId(event.target.value || null)}
            value={selectedScheduleId ?? ""}
          >
            <option value="">Escala mais recente</option>
            {(schedulesQuery.data ?? []).map((schedule) => (
              <option key={schedule.id} value={schedule.id}>
                {schedule.title} - {formatDate(schedule.startsOn)}
              </option>
            ))}
          </select>
          <Input
            onChange={(event) => setStudentSearch(event.target.value)}
            placeholder="Pesquisar aluno"
            value={studentSearch}
          />
          <Button
            disabled={!activeScheduleId || cancelSchedule.isPending}
            onClick={() => {
              if (!activeScheduleId) return;
              const confirmed = window.confirm("Deseja cancelar esta escala?");
              if (confirmed) {
                cancelSchedule.mutate({
                  scheduleId: activeScheduleId,
                  reason: "Escala cancelada pela tela administrativa.",
                });
              }
            }}
            type="button"
            variant="outline"
          >
            Cancelar escala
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
      {cancelSchedule.error ? (
        <div className="mt-3">
          <AdminErrorState message={cancelSchedule.error.message} />
        </div>
      ) : null}
      {updateAssignment.error ? (
        <div className="mt-3">
          <AdminErrorState message={updateAssignment.error.message} />
        </div>
      ) : null}
      {regenerateAssignment.error ? (
        <div className="mt-3">
          <AdminErrorState message={regenerateAssignment.error.message} />
        </div>
      ) : null}
      {regenerateDay.error ? (
        <div className="mt-3">
          <AdminErrorState message={regenerateDay.error.message} />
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
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{formatDate(date)}</CardTitle>
                  <Button
                    disabled={!activeScheduleId || regenerateDay.isPending}
                    onClick={() => {
                      if (activeScheduleId) {
                        regenerateDay.mutate({ scheduleId: activeScheduleId, assignedOn: date });
                      }
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Regenerar dia
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {dayAssignments.map((assignment) => {
                  const draft = getDraft(assignment);

                  return (
                    <div className="rounded-lg border p-3" key={assignment.id}>
                      <p className="font-medium">{assignment.location?.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {assignment.student?.fullName ?? "Sem responsavel"}
                      </p>
                      <div className="mt-2">
                        <AdminStatusBadge status={assignment.status} />
                      </div>

                      <div className="mt-3 space-y-2">
                        <select
                          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                          onChange={(event) =>
                            updateDraft(
                              assignment.id,
                              assignment,
                              "studentId",
                              event.target.value
                            )
                          }
                          value={draft.studentId}
                        >
                          <option value="">Sem responsavel</option>
                          {(studentsQuery.data ?? []).map((student) => (
                            <option key={student.id} value={student.id}>
                              {student.fullName}
                            </option>
                          ))}
                        </select>
                        <select
                          className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                          onChange={(event) =>
                            updateDraft(
                              assignment.id,
                              assignment,
                              "locationId",
                              event.target.value
                            )
                          }
                          value={draft.locationId}
                        >
                          {(locationsQuery.data ?? []).map((location) => (
                            <option key={location.id} value={location.id}>
                              {location.name}
                            </option>
                          ))}
                        </select>
                        <Input
                          onChange={(event) =>
                            updateDraft(
                              assignment.id,
                              assignment,
                              "assignedOn",
                              event.target.value
                            )
                          }
                          type="date"
                          value={draft.assignedOn}
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Button
                            disabled={updateAssignment.isPending}
                            onClick={() =>
                              updateAssignment.mutate({
                                assignmentId: assignment.id,
                                studentId: draft.studentId || null,
                                locationId: draft.locationId,
                                assignedOn: draft.assignedOn,
                              })
                            }
                            size="sm"
                            type="button"
                          >
                            Salvar
                          </Button>
                          <Button
                            disabled={regenerateAssignment.isPending}
                            onClick={() => regenerateAssignment.mutate(assignment.id)}
                            size="sm"
                            type="button"
                            variant="outline"
                          >
                            Regenerar local
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
