import type {
  CleaningLocation,
  GeneratedAssignment,
  ScheduleSlot,
  Student,
  WeeklyScheduleDraft,
  WeekdayIndex,
} from "@/features/schedules/types";

const WEEKDAY_COUNT = 5;

function shuffle<T>(items: T[], random: () => number = Math.random) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + days);
  return nextDate;
}

function toIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function assertGenerationInput(locations: CleaningLocation[], students: Student[]) {
  const totalSlots = locations.length * WEEKDAY_COUNT;
  const unassignedCount = totalSlots - students.length;

  if (locations.length !== 9) {
    throw new Error(`A escala exige 9 locais ativos. Recebido: ${locations.length}.`);
  }

  if (students.length !== 41) {
    throw new Error(`A escala exige 41 alunos ativos. Recebido: ${students.length}.`);
  }

  if (totalSlots !== 45 || unassignedCount !== 4) {
    throw new Error("A escala deve conter 45 limpezas, 41 alunos e 4 locais sem responsável.");
  }
}

function buildWeekSlots(weekStart: Date, locations: CleaningLocation[]) {
  const orderedLocations = [...locations].sort(
    (current, next) => current.displayOrder - next.displayOrder
  );
  const slots: ScheduleSlot[] = [];

  for (let dayOffset = 0; dayOffset < WEEKDAY_COUNT; dayOffset += 1) {
    const date = addDays(weekStart, dayOffset);

    for (const location of orderedLocations) {
      slots.push({
        date: toIsoDate(date),
        weekday: (dayOffset + 1) as WeekdayIndex,
        location,
      });
    }
  }

  return slots;
}

export function generateWeeklyScheduleDraft(
  weekStart: Date,
  locations: CleaningLocation[],
  students: Student[],
  random: () => number = Math.random
): WeeklyScheduleDraft {
  assertGenerationInput(locations, students);

  const slots = buildWeekSlots(weekStart, locations);
  const shuffledSlots = shuffle(slots, random);
  const shuffledStudents = shuffle(students, random);
  const unassignedCount = slots.length - students.length;
  const unassignedKeys = new Set(
    shuffledSlots
      .slice(0, unassignedCount)
      .map((slot) => `${slot.date}:${slot.location.id}`)
  );
  let studentIndex = 0;

  const assignments: GeneratedAssignment[] = slots.map((slot) => {
    const key = `${slot.date}:${slot.location.id}`;

    if (unassignedKeys.has(key)) {
      return {
        ...slot,
        student: null,
        status: "unassigned",
      };
    }

    const student = shuffledStudents[studentIndex];
    studentIndex += 1;

    return {
      ...slot,
      student,
      status: "scheduled",
    };
  });

  return {
    startsOn: toIsoDate(weekStart),
    endsOn: toIsoDate(addDays(weekStart, WEEKDAY_COUNT - 1)),
    assignments,
  };
}

export function getNextMonday(baseDate = new Date()) {
  const date = new Date(baseDate);
  const day = date.getDay();
  const daysUntilMonday = (8 - day) % 7;

  return addDays(date, daysUntilMonday);
}
