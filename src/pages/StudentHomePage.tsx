import { Link } from "react-router-dom";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import {
  useStudentAssignments,
  useStudentDashboardStats,
} from "@/features/student";
import { StudentCountdown } from "@/features/student/components/StudentCountdown";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { StudentStatCard } from "@/features/student/components/StudentStatCard";
import { StudentStatusBadge } from "@/features/student/components/StudentStatusBadge";
import { formatDate } from "@/lib/date";

export function StudentHomePage() {
  const { profile } = useAuth();
  const studentId = profile?.studentId;
  const statsQuery = useStudentDashboardStats(studentId);
  const assignmentsQuery = useStudentAssignments(studentId);
  const nextAssignment = (assignmentsQuery.data ?? []).find(
    (assignment) => assignment.status === "scheduled"
  );

  return (
    <PageShell title="Painel do aluno">
      <div className="mt-6">
        <h2 className="text-xl font-semibold">
          Olá, {profile?.fullName ?? "Aluno"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Acompanhe suas limpezas, envios, faltas e justificativas.
        </p>
      </div>

      {statsQuery.isLoading ? <LoadingState /> : null}
      {statsQuery.error ? <StudentErrorState message={statsQuery.error.message} /> : null}

      {statsQuery.data ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StudentStatCard label="Pendentes" value={statsQuery.data.scheduled} />
          <StudentStatCard label="Enviadas" value={statsQuery.data.submitted} />
          <StudentStatCard label="Validadas" value={statsQuery.data.completed} />
          <StudentStatCard label="Faltas" value={statsQuery.data.missed} />
          <StudentStatCard label="Advertências" value={statsQuery.data.warnings} />
          <StudentStatCard
            label="Justificativas pendentes"
            value={statsQuery.data.pendingJustifications}
          />
          <StudentStatCard
            label="Voluntariados"
            value={statsQuery.data.volunteerings}
          />
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader>
            <CardTitle>Próxima limpeza</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {assignmentsQuery.isLoading ? <LoadingState /> : null}
            {nextAssignment ? (
              <>
                <div>
                  <p className="text-lg font-semibold">
                    {nextAssignment.location?.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(nextAssignment.assignedOn)}
                  </p>
                </div>
                <StudentCountdown date={nextAssignment.assignedOn} />
                <StudentStatusBadge status={nextAssignment.status} />
                <Button asChild>
                  <Link to="/aluno/enviar">Enviar limpeza</Link>
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nenhuma limpeza pendente no momento.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Acessos rápidos</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Button asChild variant="outline">
              <Link to="/aluno/escala">Minha escala</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/aluno/historico">Histórico</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/aluno/justificativas">Justificativas</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/aluno/advertencias">Advertências</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
