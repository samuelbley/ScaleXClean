import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatCard } from "@/features/admin/components/AdminStatCard";
import {
  useAdminDashboardStats,
  useLatestScheduleAssignments,
} from "@/features/admin";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { formatDate } from "@/lib/date";

export function AdminHomePage() {
  const statsQuery = useAdminDashboardStats();
  const scheduleQuery = useLatestScheduleAssignments();
  const nextCleanings = (scheduleQuery.data ?? []).slice(0, 6);

  return (
    <PageShell title="Dashboard">
      {statsQuery.isLoading ? <LoadingState /> : null}
      {statsQuery.error ? <AdminErrorState message={statsQuery.error.message} /> : null}

      {statsQuery.data ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AdminStatCard
            description="Alunos disponíveis para escala"
            label="Alunos ativos"
            value={statsQuery.data.activeStudents}
          />
          <AdminStatCard
            description="Registros de limpeza no sistema"
            label="Limpezas"
            value={statsQuery.data.weeklyAssignments}
          />
          <AdminStatCard
            description="Aguardando decisão"
            label="Justificativas pendentes"
            value={statsQuery.data.pendingJustifications}
          />
          <AdminStatCard
            description="Ocorrências registradas"
            label="Advertências"
            value={statsQuery.data.warnings}
          />
          <AdminStatCard label="Pendentes" value={statsQuery.data.pendingCleanings} />
          <AdminStatCard label="Validadas" value={statsQuery.data.completedCleanings} />
          <AdminStatCard label="Faltas validas" value={statsQuery.data.missedCleanings} />
          <AdminStatCard label="Voluntariados" value={statsQuery.data.volunteerings} />
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Próximas limpezas da escala</CardTitle>
          </CardHeader>
          <CardContent>
            {scheduleQuery.isLoading ? <LoadingState /> : null}
            {nextCleanings.length > 0 ? (
              <div className="space-y-3">
                {nextCleanings.map((assignment) => (
                  <div
                    className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                    key={assignment.id}
                  >
                    <div>
                      <p className="font-medium">{assignment.location?.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(assignment.assignedOn)} ·{" "}
                        {assignment.student?.fullName ?? "Sem responsável"}
                      </p>
                    </div>
                    <AdminStatusBadge status={assignment.status} />
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ações rápidas</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Button asChild>
              <Link to="/admin/escalas">Gerar escala manual</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/limpezas">Validar limpezas</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/justificativas">Revisar justificativas</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/alunos">Gerenciar alunos</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
