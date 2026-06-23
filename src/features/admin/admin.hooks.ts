import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addStudent,
  cancelSchedule,
  fetchAbsences,
  fetchAdminDashboardStats,
  fetchCleanings,
  fetchJustifications,
  fetchLatestScheduleAssignments,
  fetchLocations,
  fetchScheduleAssignments,
  fetchSchedules,
  fetchStudents,
  fetchVolunteerings,
  fetchWarnings,
  rejectCleaning,
  regenerateAssignment,
  regenerateDay,
  removeStudent,
  reviewJustification,
  updateAssignment,
  updateStudent,
  validateCleaning,
} from "@/features/admin/admin.service";

export const adminQueryKeys = {
  dashboard: ["admin", "dashboard"],
  schedule: ["admin", "schedule"],
  scheduleAssignments: (scheduleId: string | null) => ["admin", "schedule", scheduleId ?? "latest"],
  schedules: ["admin", "schedules"],
  locations: ["admin", "locations"],
  cleanings: ["admin", "cleanings"],
  justifications: ["admin", "justifications"],
  students: ["admin", "students"],
  warnings: ["admin", "warnings"],
  absences: ["admin", "absences"],
  volunteerings: ["admin", "volunteerings"],
};

export function useAdminDashboardStats() {
  return useQuery({
    queryKey: adminQueryKeys.dashboard,
    queryFn: fetchAdminDashboardStats,
  });
}

export function useLatestScheduleAssignments() {
  return useQuery({
    queryKey: adminQueryKeys.schedule,
    queryFn: fetchLatestScheduleAssignments,
  });
}

export function useAdminSchedules() {
  return useQuery({
    queryKey: adminQueryKeys.schedules,
    queryFn: fetchSchedules,
  });
}

export function useScheduleAssignments(scheduleId: string | null) {
  return useQuery({
    queryKey: adminQueryKeys.scheduleAssignments(scheduleId),
    queryFn: () => fetchScheduleAssignments(scheduleId),
  });
}

export function useAdminLocations() {
  return useQuery({
    queryKey: adminQueryKeys.locations,
    queryFn: fetchLocations,
  });
}

export function useAdminCleanings() {
  return useQuery({
    queryKey: adminQueryKeys.cleanings,
    queryFn: fetchCleanings,
  });
}

export function useAdminJustifications() {
  return useQuery({
    queryKey: adminQueryKeys.justifications,
    queryFn: fetchJustifications,
  });
}

export function useAdminStudents() {
  return useQuery({
    queryKey: adminQueryKeys.students,
    queryFn: fetchStudents,
  });
}

export function useAdminWarnings() {
  return useQuery({
    queryKey: adminQueryKeys.warnings,
    queryFn: fetchWarnings,
  });
}

export function useAdminAbsences() {
  return useQuery({
    queryKey: adminQueryKeys.absences,
    queryFn: fetchAbsences,
  });
}

export function useAdminVolunteerings() {
  return useQuery({
    queryKey: adminQueryKeys.volunteerings,
    queryFn: fetchVolunteerings,
  });
}

export function useValidateCleaning() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: validateCleaning,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useRejectCleaning() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: rejectCleaning,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useReviewJustification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reviewJustification,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useAddStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addStudent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.students });
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard });
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateStudent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.students });
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard });
    },
  });
}

export function useRemoveStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeStudent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.students });
      void queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard });
    },
  });
}

function invalidateScheduleQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["admin"] });
  void queryClient.invalidateQueries({ queryKey: ["student"] });
}

export function useUpdateAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateAssignment,
    onSuccess: () => invalidateScheduleQueries(queryClient),
  });
}

export function useCancelSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelSchedule,
    onSuccess: () => invalidateScheduleQueries(queryClient),
  });
}

export function useRegenerateAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: regenerateAssignment,
    onSuccess: () => invalidateScheduleQueries(queryClient),
  });
}

export function useRegenerateDay() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: regenerateDay,
    onSuccess: () => invalidateScheduleQueries(queryClient),
  });
}
