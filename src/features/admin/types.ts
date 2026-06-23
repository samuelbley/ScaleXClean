export type AdminStudent = {
  id: string;
  fullName: string;
  isActive: boolean;
  createdAt: string;
};

export type AdminLocation = {
  id: string;
  name: string;
  displayOrder: number;
};

export type AdminSchedule = {
  id: string;
  title: string;
  startsOn: string;
  endsOn: string;
  status: string;
  revision?: number;
};

export type AdminAssignment = {
  id: string;
  assignedOn: string;
  status: string;
  notes: string | null;
  schedule: AdminSchedule | null;
  location: AdminLocation | null;
  student: AdminStudent | null;
};

export type AdminJustification = {
  id: string;
  reason: string;
  status: "pending" | "approved" | "denied";
  reviewNotes: string | null;
  createdAt: string;
  assignment: AdminAssignment | null;
  student: AdminStudent | null;
};

export type AdminWarning = {
  id: string;
  reason: string;
  severity: "low" | "medium" | "high";
  issuedAt: string;
  student: AdminStudent | null;
  assignment: AdminAssignment | null;
};

export type AdminAbsence = {
  id: string;
  assignedOn: string;
  status: string;
  reason: string | null;
  location: AdminLocation | null;
  schedule: AdminSchedule | null;
  student: AdminStudent | null;
};

export type AdminVolunteering = {
  id: string;
  volunteeredOn: string;
  status: "available" | "accepted" | "completed" | "expired" | "cancelled";
  notes: string | null;
  student: AdminStudent | null;
  location: AdminLocation | null;
  schedule: AdminSchedule | null;
};

export type AdminDashboardStats = {
  activeStudents: number;
  weeklyAssignments: number;
  pendingCleanings: number;
  completedCleanings: number;
  submittedCleanings: number;
  rejectedCleanings: number;
  missedCleanings: number;
  excusedAbsences: number;
  pendingJustifications: number;
  warnings: number;
  volunteerings: number;
  studentCompliance: Array<{
    studentId: string;
    fullName: string;
    total: number;
    completed: number;
    percentage: number;
  }>;
  participationRanking: Array<{
    studentId: string;
    fullName: string;
    score: number;
  }>;
};
