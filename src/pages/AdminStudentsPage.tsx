import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/shared/LoadingState";
import {
  useAddStudent,
  useAdminStudents,
  useRemoveStudent,
  useUpdateStudent,
} from "@/features/admin";
import type { AdminStudent } from "@/features/admin";
import { AdminEmptyState } from "@/features/admin/components/AdminEmptyState";
import { AdminErrorState } from "@/features/admin/components/AdminErrorState";
import { Badge } from "@/components/ui/badge";

const studentSchema = z.object({
  fullName: z.string().min(3, "Informe o nome completo."),
});

type StudentFormData = z.infer<typeof studentSchema>;

export function AdminStudentsPage() {
  const [editingStudent, setEditingStudent] = useState<AdminStudent | null>(null);
  const studentsQuery = useAdminStudents();
  const addStudent = useAddStudent();
  const updateStudent = useUpdateStudent();
  const removeStudent = useRemoveStudent();
  const students = studentsQuery.data ?? [];
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm<StudentFormData>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      fullName: "",
    },
  });

  useEffect(() => {
    reset({ fullName: editingStudent?.fullName ?? "" });
  }, [editingStudent, reset]);

  async function onSubmit(data: StudentFormData) {
    if (editingStudent) {
      await updateStudent.mutateAsync({
        id: editingStudent.id,
        fullName: data.fullName,
        isActive: editingStudent.isActive,
      });
      setEditingStudent(null);
    } else {
      await addStudent.mutateAsync(data.fullName);
    }

    reset({ fullName: "" });
  }

  return (
    <PageShell title="Alunos">
      <div className="mt-6 grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{editingStudent ? "Editar aluno" : "Adicionar aluno"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="fullName">
                  Nome completo
                </label>
                <Input id="fullName" {...register("fullName")} />
                {errors.fullName ? (
                  <p className="text-sm text-destructive">
                    {errors.fullName.message}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <Button disabled={isSubmitting} type="submit">
                  {editingStudent ? "Salvar edição" : "Adicionar"}
                </Button>
                {editingStudent ? (
                  <Button
                    onClick={() => setEditingStudent(null)}
                    type="button"
                    variant="outline"
                  >
                    Cancelar
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lista de alunos</CardTitle>
          </CardHeader>
          <CardContent>
            {studentsQuery.isLoading ? <LoadingState /> : null}
            {studentsQuery.error ? (
              <AdminErrorState message={studentsQuery.error.message} />
            ) : null}
            {!studentsQuery.isLoading && students.length === 0 ? (
              <AdminEmptyState title="Nenhum aluno cadastrado." />
            ) : null}
            <div className="space-y-3">
              {students.map((student) => (
                <div
                  className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                  key={student.id}
                >
                  <div>
                    <p className="font-medium">{student.fullName}</p>
                    <Badge variant={student.isActive ? "success" : "outline"}>
                      {student.isActive ? "Ativo" : "Removido"}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setEditingStudent(student)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Editar
                    </Button>
                    <Button
                      disabled={!student.isActive || removeStudent.isPending}
                      onClick={() => removeStudent.mutate(student.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Remover
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
