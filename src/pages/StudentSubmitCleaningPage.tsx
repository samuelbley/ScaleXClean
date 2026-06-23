import { zodResolver } from "@hookform/resolvers/zod";
import type { ChangeEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { LoadingState } from "@/components/shared/LoadingState";
import { useAuth } from "@/features/auth";
import { useStudentAssignments, useSubmitCleaning } from "@/features/student";
import { StudentEmptyState } from "@/features/student/components/StudentEmptyState";
import { StudentErrorState } from "@/features/student/components/StudentErrorState";
import { formatDate } from "@/lib/date";

const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

const submitSchema = z.object({
  assignmentId: z.string().min(1, "Selecione uma limpeza."),
  description: z.string().min(10, "Descreva a limpeza com pelo menos 10 caracteres."),
});

type SubmitFormData = z.infer<typeof submitSchema>;

function validateImages(images: File[]) {
  if (images.length !== 2) {
    return "Anexe exatamente 2 fotos.";
  }

  const invalidExtension = images.find((image) => {
    const extension = image.name.split(".").pop()?.toLowerCase() ?? "";
    return !ALLOWED_IMAGE_EXTENSIONS.includes(extension);
  });
  if (invalidExtension) {
    return "Envie somente arquivos .jpg, .jpeg, .png ou .webp.";
  }

  const invalidType = images.find((image) => !ALLOWED_IMAGE_TYPES.includes(image.type));
  if (invalidType) {
    return "Envie somente fotos JPG, JPEG, PNG ou WEBP.";
  }

  const oversized = images.find((image) => image.size > MAX_IMAGE_SIZE_BYTES);
  if (oversized) {
    return "Cada foto deve ter no máximo 20 MB.";
  }

  return null;
}

function formatFileSize(size: number) {
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function StudentSubmitCleaningPage() {
  const { profile } = useAuth();
  const assignmentsQuery = useStudentAssignments(profile?.studentId);
  const submitCleaning = useSubmitCleaning();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const pendingAssignments = useMemo(
    () => (assignmentsQuery.data ?? []).filter((assignment) => assignment.status === "scheduled"),
    [assignmentsQuery.data]
  );
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm<SubmitFormData>({
    resolver: zodResolver(submitSchema),
    defaultValues: {
      assignmentId: "",
      description: "",
    },
  });

  useEffect(() => {
    const urls = selectedImages.map((image) => URL.createObjectURL(image));
    setPreviews(urls);

    return () => {
      urls.forEach(URL.revokeObjectURL);
    };
  }, [selectedImages]);

  function handleImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const images = Array.from(event.target.files ?? []);
    setSelectedImages(images);
    setImageError(validateImages(images));
    setSuccessMessage(null);
    setUploadProgress(0);
  }

  async function onSubmit(data: SubmitFormData) {
    if (!profile?.studentId) return;

    const validationError = validateImages(selectedImages);
    if (validationError) {
      setImageError(validationError);
      return;
    }

    setImageError(null);
    setSuccessMessage(null);
    setUploadProgress(0);

    await submitCleaning.mutateAsync({
      assignmentId: data.assignmentId,
      studentId: profile.studentId,
      description: data.description,
      images: selectedImages,
      onProgress: setUploadProgress,
    });

    reset();
    setSelectedImages([]);
    setUploadProgress(100);
    setSuccessMessage("Limpeza enviada para validação.");
  }

  return (
    <PageShell title="Enviar limpeza">
      {assignmentsQuery.isLoading ? <LoadingState /> : null}
      {assignmentsQuery.error ? (
        <StudentErrorState message={assignmentsQuery.error.message} />
      ) : null}

      <Card className="mt-6 max-w-3xl">
        <CardHeader>
          <CardTitle>Comprovar limpeza</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingAssignments.length === 0 ? (
            <StudentEmptyState title="Você não possui limpezas pendentes para enviar." />
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="assignmentId">
                  Limpeza
                </label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  id="assignmentId"
                  {...register("assignmentId")}
                >
                  <option value="">Selecione</option>
                  {pendingAssignments.map((assignment) => (
                    <option key={assignment.id} value={assignment.id}>
                      {formatDate(assignment.assignedOn)} - {assignment.location?.name}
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
                <label className="text-sm font-medium" htmlFor="description">
                  Descrição da limpeza
                </label>
                <Textarea id="description" {...register("description")} />
                {errors.description ? (
                  <p className="text-sm text-destructive">
                    {errors.description.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium" htmlFor="images">
                  Fotos da limpeza
                </label>
                <input
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  className="block w-full rounded-md border border-input text-sm file:mr-3 file:border-0 file:bg-primary file:px-3 file:py-2 file:text-primary-foreground"
                  id="images"
                  multiple
                  onChange={handleImagesChange}
                  type="file"
                />
                <p className="text-xs text-muted-foreground">
                  Envie exatamente 2 fotos. Formatos permitidos: JPG, JPEG, PNG e WEBP.
                  Cada foto pode ter até 20 MB.
                </p>
                {imageError ? (
                  <p className="text-sm text-destructive">{imageError}</p>
                ) : null}

                {selectedImages.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedImages.map((image, index) => (
                      <div className="overflow-hidden rounded-lg border" key={`${image.name}-${index}`}>
                        <img
                          alt={`Preview ${index + 1}`}
                          className="aspect-video w-full object-cover"
                          src={previews[index]}
                        />
                        <div className="p-3 text-xs text-muted-foreground">
                          <p className="truncate font-medium text-foreground">{image.name}</p>
                          <p>{formatFileSize(image.size)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {(submitCleaning.isPending || uploadProgress > 0) ? (
                <div className="space-y-2">
                  <div className="h-3 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Enviando fotos: {uploadProgress}%
                  </p>
                </div>
              ) : null}

              {submitCleaning.error ? (
                <StudentErrorState message={submitCleaning.error.message} />
              ) : null}
              {successMessage ? (
                <p className="text-sm text-emerald-700">{successMessage}</p>
              ) : null}

              <Button disabled={isSubmitting || submitCleaning.isPending} type="submit">
                {isSubmitting || submitCleaning.isPending ? "Enviando..." : "Enviar limpeza"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}
