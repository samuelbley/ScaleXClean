import { supabase } from "@/services/supabase/client";
import type { CleaningAssignmentStatus } from "@/types/database";
import type {
  JustifyAbsenceInput,
  StudentAssignment,
  StudentDashboardStats,
  StudentJustification,
  StudentLocation,
  StudentSchedule,
  StudentSubmission,
  StudentVolunteering,
  StudentWarning,
  SubmitCleaningInput,
} from "@/features/student/types";

const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const STORAGE_BUCKET = "cleaning-submissions";

type AnyRecord = Record<string, unknown>;
type StudentScopedTableName =
  | "cleaning_assignments"
  | "student_warnings"
  | "cleaning_justifications"
  | "student_volunteerings";

function asRecord(value: unknown): AnyRecord | null {
  if (Array.isArray(value)) {
    return asRecord(value[0]);
  }

  if (value && typeof value === "object") {
    return value as AnyRecord;
  }

  return null;
}

function readString(row: AnyRecord, key: string) {
  const value = row[key];
  return typeof value === "string" ? value : "";
}

function readNullableString(row: AnyRecord, key: string) {
  const value = row[key];
  return typeof value === "string" ? value : null;
}

function readNumber(row: AnyRecord, key: string) {
  const value = row[key];
  return typeof value === "number" ? value : 0;
}

function mapLocation(row: AnyRecord | null | undefined): StudentLocation | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    name: readString(row, "name"),
  };
}

function mapSchedule(row: AnyRecord | null | undefined): StudentSchedule | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    title: readString(row, "title"),
    startsOn: readString(row, "starts_on"),
    endsOn: readString(row, "ends_on"),
  };
}

function mapAssignment(row: AnyRecord | null | undefined): StudentAssignment | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    assignedOn: readString(row, "assigned_on"),
    status: readString(row, "status"),
    notes: readNullableString(row, "notes"),
    location: mapLocation(asRecord(row.cleaning_locations)),
    schedule: mapSchedule(asRecord(row.cleaning_schedules)),
  };
}

async function getCount(
  table: StudentScopedTableName,
  studentId: string,
  filter?: { column: string; value: string }
) {
  let query = supabase
    .from(table)
    .select("*", { count: "exact", head: true })
    .eq("student_id", studentId);

  if (filter) {
    query = query.eq(filter.column, filter.value);
  }

  const { count, error } = await query;

  if (error) throw error;

  return count ?? 0;
}

async function getAssignmentCountByStatuses(
  studentId: string,
  statuses: CleaningAssignmentStatus[]
) {
  const { count, error } = await supabase
    .from("cleaning_assignments")
    .select("*", { count: "exact", head: true })
    .eq("student_id", studentId)
    .in("status", statuses);

  if (error) throw error;

  return count ?? 0;
}

export async function fetchStudentDashboardStats(
  studentId: string
): Promise<StudentDashboardStats> {
  const [
    scheduled,
    submitted,
    completed,
    missed,
    warnings,
    pendingJustifications,
    volunteerings,
  ] = await Promise.all([
    getCount("cleaning_assignments", studentId, {
      column: "status",
      value: "scheduled",
    }),
    getCount("cleaning_assignments", studentId, {
      column: "status",
      value: "submitted",
    }),
    getCount("cleaning_assignments", studentId, {
      column: "status",
      value: "completed",
    }),
    getAssignmentCountByStatuses(studentId, ["missed", "justification_denied"]),
    getCount("student_warnings", studentId),
    getCount("cleaning_justifications", studentId, {
      column: "status",
      value: "pending",
    }),
    getCount("student_volunteerings", studentId),
  ]);

  return {
    scheduled,
    submitted,
    completed,
    missed,
    warnings,
    pendingJustifications,
    volunteerings,
  };
}

export async function fetchStudentAssignments(studentId: string) {
  const { data, error } = await supabase
    .from("cleaning_assignments")
    .select(
      "id, assigned_on, status, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on)"
    )
    .eq("student_id", studentId)
    .order("assigned_on", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => mapAssignment(row)).filter(Boolean) as StudentAssignment[];
}

export async function fetchStudentHistory(studentId: string) {
  const { data, error } = await supabase
    .from("cleaning_submissions")
    .select(
      "id, assignment_id, description, image_path, image_size_bytes, image_mime_type, submitted_at, cleaning_submission_photos(id, image_path, image_size_bytes, image_mime_type), cleaning_assignments(id, assigned_on, status, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on))"
    )
    .eq("student_id", studentId)
    .order("submitted_at", { ascending: false });

  if (error) throw error;

  return Promise.all(
    (data ?? []).map(async (row: AnyRecord) => {
      const legacyImagePath = readString(row, "image_path");
      const photoRows = Array.isArray(row.cleaning_submission_photos)
        ? (row.cleaning_submission_photos as AnyRecord[])
        : [];
      const photos = await Promise.all(
        photoRows.map(async (photoRow) => {
          const imagePath = readString(photoRow, "image_path");
          const { data: signedUrlData } = await supabase.storage
            .from(STORAGE_BUCKET)
            .createSignedUrl(imagePath, 60 * 10);

          return {
            id: readString(photoRow, "id"),
            imagePath,
            imageUrl: signedUrlData?.signedUrl ?? null,
            imageSizeBytes: readNumber(photoRow, "image_size_bytes"),
            imageMimeType: readString(photoRow, "image_mime_type"),
          };
        })
      );
      const { data: legacySignedUrlData } =
        photos.length === 0 && legacyImagePath
          ? await supabase.storage
              .from(STORAGE_BUCKET)
              .createSignedUrl(legacyImagePath, 60 * 10)
          : { data: null };
      const firstPhoto = photos[0];

      return {
        id: readString(row, "id"),
        assignmentId: readString(row, "assignment_id"),
        description: readString(row, "description"),
        imagePath: firstPhoto?.imagePath ?? legacyImagePath,
        imageUrl: firstPhoto?.imageUrl ?? legacySignedUrlData?.signedUrl ?? null,
        imageSizeBytes: firstPhoto?.imageSizeBytes ?? readNumber(row, "image_size_bytes"),
        imageMimeType: firstPhoto?.imageMimeType ?? readString(row, "image_mime_type"),
        submittedAt: readString(row, "submitted_at"),
        photos,
        assignment: mapAssignment(asRecord(row.cleaning_assignments)),
      };
    })
  ) as Promise<StudentSubmission[]>;
}

export async function fetchStudentMissedAssignments(studentId: string) {
  const { data, error } = await supabase
    .from("cleaning_assignments")
    .select(
      "id, assigned_on, status, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on)"
    )
    .eq("student_id", studentId)
    .eq("status", "missed")
    .order("assigned_on", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => mapAssignment(row)).filter(Boolean) as StudentAssignment[];
}

export async function fetchStudentAbsences(studentId: string) {
  const { data, error } = await supabase
    .from("cleaning_assignments")
    .select(
      "id, assigned_on, status, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on)"
    )
    .eq("student_id", studentId)
    .in("status", ["missed", "excused", "justification_denied"])
    .order("assigned_on", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => mapAssignment(row)).filter(Boolean) as StudentAssignment[];
}

export async function fetchStudentWarnings(studentId: string) {
  const { data, error } = await supabase
    .from("student_warnings")
    .select(
      "id, reason, severity, issued_at, cleaning_assignments(id, assigned_on, status, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on))"
    )
    .eq("student_id", studentId)
    .order("issued_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    reason: readString(row, "reason"),
    severity: readString(row, "severity") as StudentWarning["severity"],
    issuedAt: readString(row, "issued_at"),
    assignment: mapAssignment(asRecord(row.cleaning_assignments)),
  })) as StudentWarning[];
}

export async function fetchStudentVolunteerings(studentId: string) {
  const { data, error } = await supabase
    .from("student_volunteerings")
    .select(
      "id, assignment_id, volunteered_on, status, accepted_at, due_at, completed_at, credit_used_at, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on)"
    )
    .eq("student_id", studentId)
    .order("volunteered_on", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    assignmentId: readNullableString(row, "assignment_id"),
    volunteeredOn: readString(row, "volunteered_on"),
    status: readString(row, "status") as StudentVolunteering["status"],
    acceptedAt: readNullableString(row, "accepted_at"),
    dueAt: readNullableString(row, "due_at"),
    completedAt: readNullableString(row, "completed_at"),
    creditUsedAt: readNullableString(row, "credit_used_at"),
    notes: readNullableString(row, "notes"),
    location: mapLocation(asRecord(row.cleaning_locations)),
    schedule: mapSchedule(asRecord(row.cleaning_schedules)),
  })) as StudentVolunteering[];
}

export async function fetchAvailableVolunteerings() {
  const { data, error } = await supabase
    .from("student_volunteerings")
    .select(
      "id, assignment_id, volunteered_on, status, accepted_at, due_at, completed_at, credit_used_at, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on)"
    )
    .eq("status", "available")
    .order("volunteered_on", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    assignmentId: readNullableString(row, "assignment_id"),
    volunteeredOn: readString(row, "volunteered_on"),
    status: readString(row, "status") as StudentVolunteering["status"],
    acceptedAt: readNullableString(row, "accepted_at"),
    dueAt: readNullableString(row, "due_at"),
    completedAt: readNullableString(row, "completed_at"),
    creditUsedAt: readNullableString(row, "credit_used_at"),
    notes: readNullableString(row, "notes"),
    location: mapLocation(asRecord(row.cleaning_locations)),
    schedule: mapSchedule(asRecord(row.cleaning_schedules)),
  })) as StudentVolunteering[];
}

export async function acceptVolunteering(volunteeringId: string) {
  const { error } = await supabase.rpc("accept_volunteering", {
    p_volunteering_id: volunteeringId,
  });

  if (error) throw error;
}

export async function fetchStudentJustifications(studentId: string) {
  const { data, error } = await supabase
    .from("cleaning_justifications")
    .select(
      "id, reason, status, review_notes, created_at, cleaning_assignments(id, assigned_on, status, notes, cleaning_locations(id, name), cleaning_schedules(id, title, starts_on, ends_on))"
    )
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    reason: readString(row, "reason"),
    status: readString(row, "status") as StudentJustification["status"],
    reviewNotes: readNullableString(row, "review_notes"),
    createdAt: readString(row, "created_at"),
    assignment: mapAssignment(asRecord(row.cleaning_assignments)),
  })) as StudentJustification[];
}

function assertImagesAreValid(images: File[]) {
  if (images.length === 0) {
    throw new Error("Anexe pelo menos uma foto.");
  }

  for (const image of images) {
    const extension = image.name.split(".").pop()?.toLowerCase() ?? "";

    if (!ALLOWED_IMAGE_EXTENSIONS.includes(extension)) {
      throw new Error("Envie somente arquivos .jpg, .jpeg, .png ou .webp.");
    }

    if (!ALLOWED_IMAGE_TYPES.includes(image.type)) {
      throw new Error("Envie somente imagens JPG, JPEG, PNG ou WEBP.");
    }

    if (image.size > MAX_IMAGE_SIZE_BYTES) {
      throw new Error("Cada imagem deve ter no máximo 20 MB.");
    }
  }
}

function getStorageObjectUrl(path: string) {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${encodedPath}`;
}

async function uploadImageWithProgress(params: {
  file: File;
  path: string;
  onProgress: (progress: number) => void;
}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) {
    throw new Error("Sessão expirada. Entre novamente para enviar fotos.");
  }

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", getStorageObjectUrl(params.path));
    request.setRequestHeader("Authorization", `Bearer ${token}`);
    request.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_ANON_KEY);
    request.setRequestHeader("Content-Type", params.file.type);
    request.setRequestHeader("x-upsert", "false");

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        params.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        params.onProgress(100);
        resolve();
        return;
      }

      reject(new Error(request.responseText || "Falha ao enviar imagem."));
    };

    request.onerror = () => reject(new Error("Falha de rede ao enviar imagem."));
    request.send(params.file);
  });
}

export async function submitCleaning(input: SubmitCleaningInput) {
  assertImagesAreValid(input.images);
  input.onProgress?.(0);

  const uploadedPhotos = [];

  for (const [index, image] of input.images.entries()) {
    const extension = image.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const imagePath = `${input.studentId}/${input.assignmentId}/${crypto.randomUUID()}.${extension}`;

    await uploadImageWithProgress({
      file: image,
      path: imagePath,
      onProgress: (fileProgress) => {
        const aggregateProgress = Math.round(
          ((index + fileProgress / 100) / input.images.length) * 90
        );
        input.onProgress?.(aggregateProgress);
      },
    });

    uploadedPhotos.push({
      imagePath,
      imageSizeBytes: image.size,
      imageMimeType: image.type,
    });
  }

  const firstPhoto = uploadedPhotos[0];

  if (!firstPhoto) {
    throw new Error("Nenhuma foto válida para salvar.");
  }

  const { data: submission, error: insertError } = await supabase
    .from("cleaning_submissions")
    .insert({
      assignment_id: input.assignmentId,
      student_id: input.studentId,
      description: input.description,
      image_path: firstPhoto.imagePath,
      image_size_bytes: firstPhoto.imageSizeBytes,
      image_mime_type: firstPhoto.imageMimeType,
    })
    .select("id")
    .single();

  if (insertError) throw insertError;
  input.onProgress?.(94);

  const { error: photosError } = await supabase.from("cleaning_submission_photos").insert(
    uploadedPhotos.map((photo) => ({
      submission_id: submission.id,
      assignment_id: input.assignmentId,
      student_id: input.studentId,
      image_path: photo.imagePath,
      image_size_bytes: photo.imageSizeBytes,
      image_mime_type: photo.imageMimeType,
    }))
  );

  if (photosError) throw photosError;
  input.onProgress?.(97);

  const { error: updateError } = await supabase
    .from("cleaning_assignments")
    .update({ status: "submitted", notes: input.description })
    .eq("id", input.assignmentId)
    .eq("student_id", input.studentId);

  if (updateError) throw updateError;
  input.onProgress?.(100);
}

export async function justifyAbsence(input: JustifyAbsenceInput) {
  const { error } = await supabase.from("cleaning_justifications").insert({
    assignment_id: input.assignmentId,
    student_id: input.studentId,
    reason: input.reason,
    status: "pending",
  });

  if (error) throw error;
}
