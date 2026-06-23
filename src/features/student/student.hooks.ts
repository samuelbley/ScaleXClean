import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchStudentAssignments,
  fetchStudentDashboardStats,
  fetchStudentHistory,
  fetchStudentJustifications,
  fetchStudentMissedAssignments,
  fetchStudentVolunteerings,
  fetchStudentWarnings,
  justifyAbsence,
  submitCleaning,
  acceptVolunteering,
  cancelMyVolunteering,
  fetchAvailableVolunteerings,
  fetchStudentAbsences,
} from "@/features/student/student.service";

export const studentQueryKeys = {
  dashboard: (studentId: string) => ["student", studentId, "dashboard"],
  assignments: (studentId: string) => ["student", studentId, "assignments"],
  history: (studentId: string) => ["student", studentId, "history"],
  absences: (studentId: string) => ["student", studentId, "absences"],
  missed: (studentId: string) => ["student", studentId, "missed"],
  warnings: (studentId: string) => ["student", studentId, "warnings"],
  volunteerings: (studentId: string) => ["student", studentId, "volunteerings"],
  availableVolunteerings: ["student", "available-volunteerings"],
  justifications: (studentId: string) => ["student", studentId, "justifications"],
};

export function useStudentDashboardStats(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.dashboard(studentId ?? ""),
    queryFn: () => fetchStudentDashboardStats(studentId ?? ""),
  });
}

export function useStudentAssignments(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.assignments(studentId ?? ""),
    queryFn: () => fetchStudentAssignments(studentId ?? ""),
  });
}

export function useStudentHistory(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.history(studentId ?? ""),
    queryFn: () => fetchStudentHistory(studentId ?? ""),
  });
}

export function useStudentMissedAssignments(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.missed(studentId ?? ""),
    queryFn: () => fetchStudentMissedAssignments(studentId ?? ""),
  });
}

export function useStudentAbsences(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.absences(studentId ?? ""),
    queryFn: () => fetchStudentAbsences(studentId ?? ""),
  });
}

export function useStudentWarnings(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.warnings(studentId ?? ""),
    queryFn: () => fetchStudentWarnings(studentId ?? ""),
  });
}

export function useStudentVolunteerings(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.volunteerings(studentId ?? ""),
    queryFn: () => fetchStudentVolunteerings(studentId ?? ""),
  });
}

export function useAvailableVolunteerings() {
  return useQuery({
    queryKey: studentQueryKeys.availableVolunteerings,
    queryFn: fetchAvailableVolunteerings,
  });
}

export function useStudentJustifications(studentId: string | null | undefined) {
  return useQuery({
    enabled: Boolean(studentId),
    queryKey: studentQueryKeys.justifications(studentId ?? ""),
    queryFn: () => fetchStudentJustifications(studentId ?? ""),
  });
}

export function useSubmitCleaning() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitCleaning,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["student", variables.studentId] });
    },
  });
}

export function useAcceptVolunteering(studentId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: acceptVolunteering,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: studentQueryKeys.availableVolunteerings });
      if (studentId) {
        void queryClient.invalidateQueries({ queryKey: ["student", studentId] });
      }
    },
  });
}

export function useCancelMyVolunteering(studentId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: cancelMyVolunteering,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: studentQueryKeys.availableVolunteerings });
      if (studentId) {
        void queryClient.invalidateQueries({ queryKey: ["student", studentId] });
      }
    },
  });
}

export function useJustifyAbsence() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: justifyAbsence,
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["student", variables.studentId] });
    },
  });
}
