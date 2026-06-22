import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/LoadingState";
import {
  useAdminCleanings,
  useRejectCleaning,
  useValidateCleaning,
} from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { AdminStatusBadge } from "@/features/admin/components/AdminStatusBadge";
import { formatDate } from "@/lib/date";

export function AdminCleaningsPage() {
  const cleaningsQuery = useAdminCleanings();
  const validateCleaning = useValidateCleaning();
  const rejectCleaning = useRejectCleaning();
  const cleanings = cleaningsQuery.data ?? [];

  return (
    <PageShell title="Limpezas">
      {cleaningsQuery.isLoading ? <LoadingState /> : null}
      {cleaningsQuery.error ? (
        <AdminErrorState message={cleaningsQuery.error.message} />
      ) : null}
      {!cleaningsQuery.isLoading && cleanings.length === 0 ? (
        <AdminEmptyState title="Nenhuma limpeza encontrada." />
      ) : null}

      <div className="mt-6 overflow-hidden rounded-lg border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="p-3">Data</th>
                <th className="p-3">Local</th>
                <th className="p-3">Aluno</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {cleanings.map((cleaning) => (
                <tr className="border-t" key={cleaning.id}>
                  <td className="p-3">{formatDate(cleaning.assignedOn)}</td>
                  <td className="p-3">{cleaning.location?.name}</td>
                  <td className="p-3">
                    {cleaning.student?.fullName ?? "Sem responsável"}
                  </td>
                  <td className="p-3">
                    <AdminStatusBadge status={cleaning.status} />
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        disabled={validateCleaning.isPending}
                        onClick={() => validateCleaning.mutate(cleaning.id)}
                        size="sm"
                        type="button"
                      >
                        Validar
                      </Button>
                      <Button
                        disabled={rejectCleaning.isPending}
                        onClick={() =>
                          rejectCleaning.mutate({
                            assignmentId: cleaning.id,
                          })
                        }
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        Reprovar
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageShell>
  );
}
