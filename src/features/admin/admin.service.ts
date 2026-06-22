import { supabase } from "@/services/supabase/client";
import type { Database } from "@/types/database";
import type {
  AdminAbsence,
  AdminAssignment,
  AdminDashboardStats,
  AdminJustification,
  AdminLocation,
  AdminSchedule,
  AdminStudent,
  AdminVolunteering,
  AdminWarning,
} from "@/features/admin/types";

type AnyRecord = Record<string, unknown>;
type TableName = keyof Database["public"]["Tables"];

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

function readBoolean(row: AnyRecord, key: string) {
  return row[key] === true;
}

function readNumber(row: AnyRecord, key: string) {
  const value = row[key];
  return typeof value === "number" ? value : 0;
}

function mapStudent(row: AnyRecord | null | undefined): AdminStudent | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    fullName: readString(row, "full_name"),
    isActive: readBoolean(row, "is_active"),
    createdAt: readString(row, "created_at"),
  };
}

function mapLocation(row: AnyRecord | null | undefined): AdminLocation | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    name: readString(row, "name"),
    displayOrder: readNumber(row, "display_order"),
  };
}

function mapSchedule(row: AnyRecord | null | undefined): AdminSchedule | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    title: readString(row, "title"),
    startsOn: readString(row, "starts_on"),
    endsOn: readString(row, "ends_on"),
    status: readString(row, "status"),
  };
}

function mapAssignment(row: AnyRecord | null | undefined): AdminAssignment | null {
  if (!row) return null;

  return {
    id: readString(row, "id"),
    assignedOn: readString(row, "assigned_on"),
    status: readString(row, "status"),
    notes: readNullableString(row, "notes"),
    schedule: mapSchedule(asRecord(row.cleaning_schedules)),
    location: mapLocation(asRecord(row.cleaning_locations)),
    student: mapStudent(asRecord(row.students)),
  };
}

async function getCount(
  table: TableName,
  filter?: { column: string; value: string | boolean }
) {
  let query = supabase.from(table).select("*", {
    count: "exact",
    head: true,
  });

  if (filter) {
    query = query.eq(filter.column, filter.value);
  }

  const { count, error } = await query;

  if (error) throw error;

  return count ?? 0;
}

async function getCountIn(table: TableName, column: string, values: string[]) {
  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true })
    .in(column, values);

  if (error) throw error;

  return count ?? 0;
}

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [
    activeStudents,
    weeklyAssignments,
    pendingCleanings,
    completedCleanings,
    missedCleanings,
    pendingJustifications,
    warnings,
    volunteerings,
  ] = await Promise.all([
    getCount("students", { column: "is_active", value: true }),
    getCount("cleaning_assignments"),
    getCount("cleaning_assignments", { column: "status", value: "scheduled" }),
    getCount("cleaning_assignments", { column: "status", value: "completed" }),
    getCountIn("cleaning_assignments", "status", ["missed", "justification_denied"]),
    getCount("cleaning_justifications", { column: "status", value: "pending" }),
    getCount("student_warnings"),
    getCount("student_volunteerings"),
  ]);

  return {
    activeStudents,
    weeklyAssignments,
    pendingCleanings,
    completedCleanings,
    missedCleanings,
    pendingJustifications,
    warnings,
    volunteerings,
  };
}

export async function fetchStudents(): Promise<AdminStudent[]> {
  const { data, error } = await supabase
    .from("students")
    .select("id, full_name, is_active, created_at")
    .order("full_name");

  if (error) throw error;

  return (data ?? []).map(mapStudent).filter(Boolean) as AdminStudent[];
}

export async function addStudent(fullName: string) {
  const { error } = await supabase.from("students").insert({
    full_name: fullName,
    is_active: true,
  });

  if (error) throw error;
}

export async function updateStudent(params: {
  id: string;
  fullName: string;
  isActive: boolean;
}) {
  const { error } = await supabase
    .from("students")
    .update({
      full_name: params.fullName,
      is_active: params.isActive,
    })
    .eq("id", params.id);

  if (error) throw error;
}

export async function removeStudent(id: string) {
  const { error } = await supabase
    .from("students")
    .update({ is_active: false })
    .eq("id", id);

  if (error) throw error;
}

export async function fetchLatestScheduleAssignments(): Promise<AdminAssignment[]> {
  const { data: schedule, error: scheduleError } = await supabase
    .from("cleaning_schedules")
    .select("id")
    .order("starts_on", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (scheduleError) throw scheduleError;
  if (!schedule) return [];

  const { data, error } = await supabase
    .from("cleaning_assignments")
    .select(
      "id, assigned_on, status, notes, cleaning_schedules(id, title, starts_on, ends_on, status), cleaning_locations(id, name, display_order), students(id, full_name, is_active, created_at)"
    )
    .eq("schedule_id", schedule.id)
    .order("assigned_on")
    .order("display_order", {
      referencedTable: "cleaning_locations",
      ascending: true,
    });

  if (error) throw error;

  return (data ?? []).map(mapAssignment).filter(Boolean) as AdminAssignment[];
}

export async function fetchCleanings(): Promise<AdminAssignment[]> {
  const { data, error } = await supabase
    .from("cleaning_assignments")
    .select(
      "id, assigned_on, status, notes, cleaning_schedules(id, title, starts_on, ends_on, status), cleaning_locations(id, name, display_order), students(id, full_name, is_active, created_at)"
    )
    .order("assigned_on", { ascending: false })
    .limit(120);

  if (error) throw error;

  return (data ?? []).map(mapAssignment).filter(Boolean) as AdminAssignment[];
}

export async function validateCleaning(assignmentId: string) {
  const { error: updateError } = await supabase
    .from("cleaning_assignments")
    .update({ status: "completed" })
    .eq("id", assignmentId);

  if (updateError) throw updateError;

  const { error: logError } = await supabase.from("cleaning_attendance_logs").insert({
    assignment_id: assignmentId,
    status: "completed",
    notes: "Limpeza validada pelo administrador.",
  });

  if (logError) throw logError;
}

export async function rejectCleaning(params: {
  assignmentId: string;
  reason?: string;
}) {
  const reason = params.reason || "Limpeza reprovada pelo administrador.";
  const { error: updateError } = await supabase
    .from("cleaning_assignments")
    .update({ status: "missed", notes: reason })
    .eq("id", params.assignmentId);

  if (updateError) throw updateError;

  const { error: logError } = await supabase.from("cleaning_attendance_logs").insert({
    assignment_id: params.assignmentId,
    status: "missed",
    notes: reason,
  });

  if (logError) throw logError;
}

export async function fetchJustifications(): Promise<AdminJustification[]> {
  const { data, error } = await supabase
    .from("cleaning_justifications")
    .select(
      "id, reason, status, review_notes, created_at, students(id, full_name, is_active, created_at), cleaning_assignments(id, assigned_on, status, notes, cleaning_schedules(id, title, starts_on, ends_on, status), cleaning_locations(id, name, display_order), students(id, full_name, is_active, created_at))"
    )
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    reason: readString(row, "reason"),
    status: readString(row, "status") as AdminJustification["status"],
    reviewNotes: readNullableString(row, "review_notes"),
    createdAt: readString(row, "created_at"),
    assignment: mapAssignment(asRecord(row.cleaning_assignments)),
    student: mapStudent(asRecord(row.students)),
  }));
}

export async function reviewJustification(params: {
  id: string;
  assignmentId: string | null;
  approved: boolean;
  reviewerId: string | null;
  notes?: string;
}) {
  const status = params.approved ? "approved" : "denied";
  const assignmentStatus = params.approved ? "excused" : "justification_denied";

  const { error } = await supabase
    .from("cleaning_justifications")
    .update({
      status,
      reviewed_by: params.reviewerId,
      reviewed_at: new Date().toISOString(),
      review_notes:
        params.notes ?? (params.approved ? "Justificativa aprovada." : "Justificativa negada."),
    })
    .eq("id", params.id);

  if (error) throw error;

  if (params.assignmentId) {
    const { error: assignmentError } = await supabase
      .from("cleaning_assignments")
      .update({ status: assignmentStatus })
      .eq("id", params.assignmentId);

    if (assignmentError) throw assignmentError;
  }
}

export async function fetchWarnings(): Promise<AdminWarning[]> {
  const { data, error } = await supabase
    .from("student_warnings")
    .select(
      "id, reason, severity, issued_at, students(id, full_name, is_active, created_at), cleaning_assignments(id, assigned_on, status, notes, cleaning_schedules(id, title, starts_on, ends_on, status), cleaning_locations(id, name, display_order), students(id, full_name, is_active, created_at))"
    )
    .order("issued_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    reason: readString(row, "reason"),
    severity: readString(row, "severity") as AdminWarning["severity"],
    issuedAt: readString(row, "issued_at"),
    student: mapStudent(asRecord(row.students)),
    assignment: mapAssignment(asRecord(row.cleaning_assignments)),
  }));
}

export async function fetchAbsences(): Promise<AdminAbsence[]> {
  const { data, error } = await supabase
    .from("cleaning_assignments")
    .select(
      "id, assigned_on, status, notes, cleaning_schedules(id, title, starts_on, ends_on, status), cleaning_locations(id, name, display_order), students(id, full_name, is_active, created_at)"
    )
    .in("status", ["missed", "excused", "justification_denied"])
    .order("assigned_on", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    assignedOn: readString(row, "assigned_on"),
    status: readString(row, "status"),
    reason: readNullableString(row, "notes"),
    location: mapLocation(asRecord(row.cleaning_locations)),
    schedule: mapSchedule(asRecord(row.cleaning_schedules)),
    student: mapStudent(asRecord(row.students)),
  }));
}

export async function fetchVolunteerings(): Promise<AdminVolunteering[]> {
  const { data, error } = await supabase
    .from("student_volunteerings")
    .select(
      "id, volunteered_on, status, notes, students(id, full_name, is_active, created_at), cleaning_locations(id, name, display_order), cleaning_schedules(id, title, starts_on, ends_on, status)"
    )
    .order("volunteered_on", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row: AnyRecord) => ({
    id: readString(row, "id"),
    volunteeredOn: readString(row, "volunteered_on"),
    status: readString(row, "status") as AdminVolunteering["status"],
    notes: readNullableString(row, "notes"),
    student: mapStudent(asRecord(row.students)),
    location: mapLocation(asRecord(row.cleaning_locations)),
    schedule: mapSchedule(asRecord(row.cleaning_schedules)),
  }));
}
