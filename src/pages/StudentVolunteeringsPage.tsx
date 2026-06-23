import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import {
  useAcceptVolunteering,
  useAvailableVolunteerings,
  useCancelMyVolunteering,
  useStudentVolunteerings,
} from "@/features/student";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { StudentStatusBadge } from "@/features/student/components/StudentStatusBadge";
import { formatDate, formatDateTime } from "@/lib/date";

export function StudentVolunteeringsPage() {
  const { profile } = useAuth();
  const volunteeringsQuery = useStudentVolunteerings(profile?.studentId);
  const availableQuery = useAvailableVolunteerings();
  const acceptVolunteering = useAcceptVolunteering(profile?.studentId);
  const cancelVolunteering = useCancelMyVolunteering(profile?.studentId);
  const volunteerings = volunteeringsQuery.data ?? [];
  const availableVolunteerings = availableQuery.data ?? [];

  return (
    <PageShell title="Meus voluntariados">
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Locais disponíveis</CardTitle>
          </CardHeader>
          <CardContent>
            {availableQuery.isLoading ? <LoadingState /> : null}
            {availableQuery.error ? (
              <StudentErrorState message={availableQuery.error.message} />
            ) : null}
            {!availableQuery.isLoading && availableVolunteerings.length === 0 ? (
              <StudentEmptyState title="Nenhum local disponível para voluntariado." />
            ) : null}

            <div className="space-y-3">
              {availableVolunteerings.map((volunteering) => (
                <div className="rounded-lg border p-3" key={volunteering.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {volunteering.location?.name ?? "Local não informado"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(volunteering.volunteeredOn)}
                      </p>
                    </div>
                    <StudentStatusBadge status={volunteering.status} />
                  </div>
                  <Button
                    className="mt-3"
                    disabled={acceptVolunteering.isPending}
                    onClick={() => acceptVolunteering.mutate(volunteering.id)}
                    size="sm"
                    type="button"
                  >
                    Aceitar voluntariado
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Meus registros</CardTitle>
          </CardHeader>
          <CardContent>
            {volunteeringsQuery.isLoading ? <LoadingState /> : null}
            {volunteeringsQuery.error ? (
              <StudentErrorState message={volunteeringsQuery.error.message} />
            ) : null}
            {acceptVolunteering.error ? (
              <div className="mb-3">
                <StudentErrorState message={acceptVolunteering.error.message} />
              </div>
            ) : null}
            {cancelVolunteering.error ? (
              <div className="mb-3">
                <StudentErrorState message={cancelVolunteering.error.message} />
              </div>
            ) : null}
            {!volunteeringsQuery.isLoading && volunteerings.length === 0 ? (
              <StudentEmptyState title="Você ainda não aceitou voluntariados." />
            ) : null}

            <div className="space-y-3">
              {volunteerings.map((volunteering) => (
                <div className="rounded-lg border p-3" key={volunteering.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">
                        {volunteering.location?.name ?? "Voluntariado"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(volunteering.volunteeredOn)}
                      </p>
                    </div>
                    <StudentStatusBadge status={volunteering.status} />
                  </div>

                  {volunteering.dueAt && volunteering.status === "accepted" ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Prazo para concluir: {formatDateTime(volunteering.dueAt)}
                    </p>
                  ) : null}

                  {volunteering.status === "accepted" ? (
                    <Button
                      className="mt-3"
                      disabled={cancelVolunteering.isPending}
                      onClick={() => {
                        const confirmed = window.confirm(
                          "Deseja desistir deste voluntariado? O local voltara para a lista."
                        );
                        if (confirmed) {
                          cancelVolunteering.mutate(volunteering.id);
                        }
                      }}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Desistir
                    </Button>
                  ) : null}

                  {volunteering.completedAt ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Concluído em {formatDateTime(volunteering.completedAt)}
                    </p>
                  ) : null}

                  {volunteering.creditUsedAt ? (
                    <p className="mt-2 text-sm text-emerald-700">
                      Crédito usado automaticamente para remover uma falta.
                    </p>
                  ) : null}

                  {volunteering.notes ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {volunteering.notes}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
