import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import {
  useJustifyAbsence,
  useStudentJustifications,
  useStudentMissedAssignments,
} from "@/features/student";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { StudentStatusBadge } from "@/features/student/components/StudentStatusBadge";
import { formatDate, formatDateTime } from "@/lib/date";

const justificationSchema = z.object({
  assignmentId: z.string().min(1, "Selecione uma falta."),
  reason: z.string().min(10, "Escreva uma justificativa com pelo menos 10 caracteres."),
});

type JustificationFormData = z.infer<typeof justificationSchema>;

export function StudentJustificationsPage() {
  const { profile } = useAuth();
  const studentId = profile?.studentId;
  const missedQuery = useStudentMissedAssignments(studentId);
  const justificationsQuery = useStudentJustifications(studentId);
  const justifyAbsence = useJustifyAbsence();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const justifications = useMemo(
    () => justificationsQuery.data ?? [],
    [justificationsQuery.data]
  );
  const justifiedAssignmentIds = useMemo(
    () => new Set(justifications.map((justification) => justification.assignment?.id)),
    [justifications]
  );
  const justifiableAbsences = (missedQuery.data ?? []).filter(
    (absence) => !justifiedAssignmentIds.has(absence.id)
  );
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm<JustificationFormData>({
    resolver: zodResolver(justificationSchema),
    defaultValues: {
      assignmentId: "",
      reason: "",
    },
  });

  async function onSubmit(data: JustificationFormData) {
    if (!studentId) return;

    setSuccessMessage(null);
    await justifyAbsence.mutateAsync({
      assignmentId: data.assignmentId,
      studentId,
      reason: data.reason,
    });
    reset();
    setSuccessMessage("Justificativa enviada para análise.");
  }

  return (
    <PageShell title="Justificativas">
      <div className="mt-6 grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Justificar falta</CardTitle>
          </CardHeader>
          <CardContent>
            {missedQuery.isLoading ? <LoadingState /> : null}
            {justifiableAbsences.length === 0 ? (
              <StudentEmptyState title="Não há faltas disponíveis para justificar." />
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="assignmentId">
                    Falta
                  </label>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    id="assignmentId"
                    {...register("assignmentId")}
                  >
                    <option value="">Selecione</option>
                    {justifiableAbsences.map((absence) => (
                      <option key={absence.id} value={absence.id}>
                        {formatDate(absence.assignedOn)} - {absence.location?.name}
                      </option>
                    ))}
                  </select>
                  {errors.assignmentId ? (
                    <p className="text-sm text-destructive">
                      {errors.assignmentId.message}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="reason">
                    Justificativa
                  </label>
                  <Textarea id="reason" {...register("reason")} />
                  {errors.reason ? (
                    <p className="text-sm text-destructive">
                      {errors.reason.message}
                    </p>
                  ) : null}
                </div>
                {justifyAbsence.error ? (
                  <StudentErrorState message={justifyAbsence.error.message} />
                ) : null}
                {successMessage ? (
                  <p className="text-sm text-emerald-700">{successMessage}</p>
                ) : null}
                <Button disabled={isSubmitting || justifyAbsence.isPending} type="submit">
                  Enviar justificativa
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Acompanhamento</CardTitle>
          </CardHeader>
          <CardContent>
            {justificationsQuery.isLoading ? <LoadingState /> : null}
            {justificationsQuery.error ? (
              <StudentErrorState message={justificationsQuery.error.message} />
            ) : null}
            {!justificationsQuery.isLoading && justifications.length === 0 ? (
              <StudentEmptyState title="Nenhuma justificativa enviada." />
            ) : null}
            <div className="space-y-3">
              {justifications.map((justification) => (
                <div className="rounded-lg border p-3" key={justification.id}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">
                      {justification.assignment?.location?.name ?? "Falta"}
                    </p>
                    <StudentStatusBadge status={justification.status} />
                  </div>
                  <p className="mt-2 text-sm">{justification.reason}</p>
                  {justification.reviewNotes ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {justification.reviewNotes}
                    </p>
                  ) : null}
                  <p className="mt-2 text-xs text-muted-foreground">
                    Enviada em {formatDateTime(justification.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
