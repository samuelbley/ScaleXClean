export type WeekdayIndex = 1 | 2 | 3 | 4 | 5;

export type CleaningLocation = {
  id: string;
  name: string;
  displayOrder: number;
};

export type Student = {
  id: string;
  fullName: string;
};

export type ScheduleSlot = {
  date: string;
  weekday: WeekdayIndex;
  location: CleaningLocation;
};

export type GeneratedAssignment = ScheduleSlot & {
  student: Student | null;
  status: "scheduled" | "unassigned";
};

export type WeeklyScheduleDraft = {
  startsOn: string;
  endsOn: string;
  assignments: GeneratedAssignment[];
};
