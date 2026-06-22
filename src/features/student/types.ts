export type StudentLocation = {
  id: string;
  name: string;
};

export type StudentSchedule = {
  id: string;
  title: string;
  startsOn: string;
  endsOn: string;
};

export type StudentAssignment = {
  id: string;
  assignedOn: string;
  status: string;
  notes: string | null;
  location: StudentLocation | null;
  schedule: StudentSchedule | null;
};

export type StudentSubmission = {
  id: string;
  assignmentId: string;
  description: string;
  imagePath: string;
  imageUrl: string | null;
  imageSizeBytes: number;
  imageMimeType: string;
  submittedAt: string;
  photos: StudentSubmissionPhoto[];
  assignment: StudentAssignment | null;
};

export type StudentSubmissionPhoto = {
  id: string;
  imagePath: string;
  imageUrl: string | null;
  imageSizeBytes: number;
  imageMimeType: string;
};

export type StudentJustification = {
  id: string;
  reason: string;
  status: "pending" | "approved" | "denied";
  reviewNotes: string | null;
  createdAt: string;
  assignment: StudentAssignment | null;
};

export type StudentWarning = {
  id: string;
  reason: string;
  severity: "low" | "medium" | "high";
  issuedAt: string;
  assignment: StudentAssignment | null;
};

export type StudentVolunteering = {
  id: string;
  assignmentId: string | null;
  volunteeredOn: string;
  status: "available" | "accepted" | "completed" | "expired" | "cancelled";
  acceptedAt: string | null;
  dueAt: string | null;
  completedAt: string | null;
  creditUsedAt: string | null;
  notes: string | null;
  location: StudentLocation | null;
  schedule: StudentSchedule | null;
};

export type StudentDashboardStats = {
  scheduled: number;
  submitted: number;
  completed: number;
  missed: number;
  warnings: number;
  pendingJustifications: number;
  volunteerings: number;
};

export type SubmitCleaningInput = {
  assignmentId: string;
  studentId: string;
  description: string;
  images: File[];
  onProgress?: (progress: number) => void;
};

export type JustifyAbsenceInput = {
  assignmentId: string;
  studentId: string;
  reason: string;
};
