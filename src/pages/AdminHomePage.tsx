import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatCard } from "@/features/admin/components/AdminStatCard";
import { useAdminDashboardStats, useLatestScheduleAssignments } from "@/features/admin";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { formatDate } from "@/lib/date";

type BarItem = {
  label: string;
  value: number;
  tone: string;
};

function MetricBars({ items }: { items: BarItem[] }) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span>{item.label}</span>
            <span className="font-medium">{item.value}</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full ${item.tone}`}
              style={{ width: `${Math.max((item.value / max) * 100, item.value > 0 ? 8 : 0)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminHomePage() {
  const statsQuery = useAdminDashboardStats();
  const scheduleQuery = useLatestScheduleAssignments();
  const nextCleanings = (scheduleQuery.data ?? []).slice(0, 6);
  const stats = statsQuery.data;

  return (
    <PageShell title="Dashboard">
      {statsQuery.isLoading ? <LoadingState /> : null}
      {statsQuery.error ? <AdminErrorState message={statsQuery.error.message} /> : null}

      {stats ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStatCard
              description="Alunos disponiveis para escala"
              label="Alunos ativos"
              value={stats.activeStudents}
            />
            <AdminStatCard
              description="Registros de limpeza no sistema"
              label="Limpezas"
              value={stats.weeklyAssignments}
            />
            <AdminStatCard
              description="Aguardando decisao"
              label="Justificativas pendentes"
              value={stats.pendingJustifications}
            />
            <AdminStatCard
              description="Ocorrencias registradas"
              label="Advertencias"
              value={stats.warnings}
            />
            <AdminStatCard label="Pendentes" value={stats.pendingCleanings} />
            <AdminStatCard label="Aguardando validacao" value={stats.submittedCleanings} />
            <AdminStatCard label="Validadas" value={stats.completedCleanings} />
            <AdminStatCard label="Voluntariados" value={stats.volunteerings} />
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Limpezas e faltas</CardTitle>
              </CardHeader>
              <CardContent>
                <MetricBars
                  items={[
                    {
                      label: "Concluidas",
                      value: stats.completedCleanings,
                      tone: "bg-emerald-600",
                    },
                    {
                      label: "Pendentes",
                      value: stats.pendingCleanings,
                      tone: "bg-amber-500",
                    },
                    {
                      label: "Recusadas",
                      value: stats.rejectedCleanings,
                      tone: "bg-rose-600",
                    },
                    {
                      label: "Faltas validas",
                      value: stats.missedCleanings,
                      tone: "bg-red-700",
                    },
                    {
                      label: "Faltas justificadas",
                      value: stats.excusedAbsences,
                      tone: "bg-sky-600",
                    },
                  ]}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Cumprimento por aluno</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.studentCompliance.map((student) => (
                    <div key={student.studentId}>
                      <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                        <span className="truncate">{student.fullName}</span>
                        <span className="font-medium">{student.percentage}%</span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${student.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ranking participativo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.participationRanking.map((student, index) => (
                    <div
                      className="flex items-center justify-between gap-3 rounded-md border p-2 text-sm"
                      key={student.studentId}
                    >
                      <span className="truncate">
                        {index + 1}. {student.fullName}
                      </span>
                      <span className="font-medium">{student.score}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Proximas limpezas da escala</CardTitle>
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
                        {formatDate(assignment.assignedOn)} -{" "}
                        {assignment.student?.fullName ?? "Sem responsavel"}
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
            <CardTitle>Acoes rapidas</CardTitle>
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
