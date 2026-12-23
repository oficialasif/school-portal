import type { EducationLevel } from "@/generated/prisma/enums";

export const ROUTINE_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
] as const;

export type RoutineDay = (typeof ROUTINE_DAYS)[number];

export interface PeriodSlot {
  periodNumber: number;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  label: string;
}

export interface BreakSlot {
  afterPeriod: number;
  startTime: string;
  endTime: string;
  durationMin: number;
  label: string;
}

export interface ShiftSchedule {
  key: "PRIMARY_EARLY" | "PRIMARY_UPPER" | "SECONDARY" | "HIGHER_SECONDARY";
  level: EducationLevel;
  title: string;
  shortTitle: string;
  hoursLabel: string;
  breakLabel: string;
  breakSlot: BreakSlot | null;
  periods: PeriodSlot[];
  defaultSections: string[];
}

export const TEACHER_DAILY_MAX = 4;
export const TEACHER_DAILY_MIN_TARGET = 3;

/**
 * Primary (Class 1–3): 09:00–11:00 (Morning Shift, 6 periods × 20 min)
 * Note: Primary Class 1–3 & 4–5 run in separate non-overlapping shifts.
 */
export const PRIMARY_EARLY_SHIFT: ShiftSchedule = {
  key: "PRIMARY_EARLY",
  level: "PRIMARY",
  title: "Primary (Class 1–3)",
  shortTitle: "Class 1–3",
  hoursLabel: "09:00 – 11:00",
  breakLabel: "Short transition",
  breakSlot: null,
  defaultSections: ["A"],
  periods: [
    { periodNumber: 1, startTime: "09:00", endTime: "09:20", label: "P1" },
    { periodNumber: 2, startTime: "09:20", endTime: "09:40", label: "P2" },
    { periodNumber: 3, startTime: "09:40", endTime: "10:00", label: "P3" },
    { periodNumber: 4, startTime: "10:00", endTime: "10:20", label: "P4" },
    { periodNumber: 5, startTime: "10:20", endTime: "10:40", label: "P5" },
    { periodNumber: 6, startTime: "10:40", endTime: "11:00", label: "P6" },
  ],
};

/**
 * Primary (Class 4–5): 11:00–15:00 with 30 min break (6 periods × 35 min)
 */
export const PRIMARY_UPPER_SHIFT: ShiftSchedule = {
  key: "PRIMARY_UPPER",
  level: "PRIMARY",
  title: "Primary (Class 4–5)",
  shortTitle: "Class 4–5",
  hoursLabel: "11:00 – 15:00",
  breakLabel: "30 min break (12:45–13:15)",
  breakSlot: {
    afterPeriod: 3,
    startTime: "12:45",
    endTime: "13:15",
    durationMin: 30,
    label: "Tiffin Break (30 min)",
  },
  defaultSections: ["A"],
  periods: [
    { periodNumber: 1, startTime: "11:00", endTime: "11:35", label: "P1" },
    { periodNumber: 2, startTime: "11:35", endTime: "12:10", label: "P2" },
    { periodNumber: 3, startTime: "12:10", endTime: "12:45", label: "P3" },
    { periodNumber: 4, startTime: "13:15", endTime: "13:50", label: "P4" },
    { periodNumber: 5, startTime: "13:50", endTime: "14:25", label: "P5" },
    { periodNumber: 6, startTime: "14:25", endTime: "15:00", label: "P6" },
  ],
};

/**
 * Secondary (Class 6–10): 10:00–15:00 with 45 min break (6 periods)
 */
export const SECONDARY_SHIFT: ShiftSchedule = {
  key: "SECONDARY",
  level: "SECONDARY",
  title: "Secondary (Class 6–10)",
  shortTitle: "Secondary",
  hoursLabel: "10:00 – 15:00",
  breakLabel: "45 min break (12:15–13:00)",
  breakSlot: {
    afterPeriod: 3,
    startTime: "12:15",
    endTime: "13:00",
    durationMin: 45,
    label: "Tiffin Break (45 min)",
  },
  defaultSections: ["A", "B"],
  periods: [
    { periodNumber: 1, startTime: "10:00", endTime: "10:45", label: "P1" },
    { periodNumber: 2, startTime: "10:45", endTime: "11:30", label: "P2" },
    { periodNumber: 3, startTime: "11:30", endTime: "12:15", label: "P3" },
    { periodNumber: 4, startTime: "13:00", endTime: "13:40", label: "P4" },
    { periodNumber: 5, startTime: "13:40", endTime: "14:20", label: "P5" },
    { periodNumber: 6, startTime: "14:20", endTime: "15:00", label: "P6" },
  ],
};

/**
 * Higher Secondary / College (Class 11–12): 09:00–15:00 with 30 min break (6 periods × 55 min)
 */
export const COLLEGE_SHIFT: ShiftSchedule = {
  key: "HIGHER_SECONDARY",
  level: "HIGHER_SECONDARY",
  title: "College / HSC (Class 11–12)",
  shortTitle: "College (HSC)",
  hoursLabel: "09:00 – 15:00",
  breakLabel: "30 min break (11:45–12:15)",
  breakSlot: {
    afterPeriod: 3,
    startTime: "11:45",
    endTime: "12:15",
    durationMin: 30,
    label: "Break (30 min)",
  },
  defaultSections: ["A", "B", "C"],
  periods: [
    { periodNumber: 1, startTime: "09:00", endTime: "09:55", label: "P1" },
    { periodNumber: 2, startTime: "09:55", endTime: "10:50", label: "P2" },
    { periodNumber: 3, startTime: "10:50", endTime: "11:45", label: "P3" },
    { periodNumber: 4, startTime: "12:15", endTime: "13:10", label: "P4" },
    { periodNumber: 5, startTime: "13:10", endTime: "14:05", label: "P5" },
    { periodNumber: 6, startTime: "14:05", endTime: "15:00", label: "P6" },
  ],
};

export function extractClassNumber(className: string): number | null {
  const match = className.match(/\b(1[0-2]|[1-9])\b/);
  return match ? Number(match[1]) : null;
}

export function getShiftForClass(
  className: string,
  level: EducationLevel
): ShiftSchedule {
  if (level === "HIGHER_SECONDARY") return COLLEGE_SHIFT;
  if (level === "SECONDARY") return SECONDARY_SHIFT;
  const num = extractClassNumber(className);
  if (num !== null && num <= 3) return PRIMARY_EARLY_SHIFT;
  return PRIMARY_UPPER_SHIFT;
}

export function getAllowedSectionNames(
  className: string,
  level: EducationLevel,
  existingSectionNames: string[]
): string[] {
  const upper = existingSectionNames.map((s) => s.toUpperCase());
  if (level === "PRIMARY") {
    return upper.includes("A") ? ["A"] : upper.slice(0, 1);
  }
  if (level === "HIGHER_SECONDARY") {
    const allowed = upper.filter((s) => s === "A" || s === "B" || s === "C");
    return allowed.length > 0 ? allowed : upper;
  }
  const num = extractClassNumber(className);
  if (num !== null && num >= 6 && num <= 8) {
    const allowed = upper.filter((s) => s === "A" || s === "B");
    return allowed.length > 0 ? allowed : upper;
  }
  return upper;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function intervalsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(aEnd) > toMinutes(bStart);
}

// ============================================================================
// CONFLICT-FREE, WORKLOAD-BALANCED GENERATOR
// ============================================================================

export interface GeneratorAssignment {
  classId: string;
  sectionId: string;
  subjectId: string | null;
  staffId: string;
  isClassTeacher: boolean;
}

export interface GeneratorClass {
  id: string;
  name: string;
  level: EducationLevel;
  sections: { id: string; name: string }[];
  subjects: { id: string; code: string; name: string }[];
}

export interface ExistingSlot {
  staffId: string | null;
  sectionId: string;
  subjectId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

export interface GeneratedSlot {
  classId: string;
  sectionId: string;
  subjectId: string;
  staffId: string | null;
  dayOfWeek: RoutineDay;
  startTime: string;
  endTime: string;
}

export interface GenerationReport {
  slots: GeneratedSlot[];
  unfilledCount: number;
  warnings: string[];
  teacherLoadSummary: {
    staffId: string;
    minDaily: number;
    maxDaily: number;
    totalWeekly: number;
    belowTargetDays: number;
  }[];
}

export function generateLevelRoutine(input: {
  level: EducationLevel;
  classes: GeneratorClass[];
  assignments: GeneratorAssignment[];
  existingSlots: ExistingSlot[]; // entries from other levels or kept entries
}): GenerationReport {
  const { level, classes, assignments, existingSlots } = input;
  const targetClasses = classes.filter((c) => c.level === level);
  const warnings: string[] = [];
  const generated: GeneratedSlot[] = [];

  // Track occupied intervals per teacher & per section across ALL existing + new slots
  const teacherBookings = new Map<
    string,
    { day: string; start: string; end: string }[]
  >();
  const sectionBookings = new Map<
    string,
    { day: string; start: string; end: string; subjectId: string }[]
  >();
  const teacherDailyCount = new Map<string, number>(); // key: `${staffId}:${day}`
  const teacherSubjectWeekCount = new Map<string, number>(); // key: `${sectionId}:${subjectId}`
  const teacherDaysSet = new Map<string, Set<string>>();

  const addBooking = (
    staffId: string | null,
    sectionId: string,
    subjectId: string,
    day: string,
    start: string,
    end: string
  ) => {
    if (staffId) {
      if (!teacherBookings.has(staffId)) teacherBookings.set(staffId, []);
      teacherBookings.get(staffId)!.push({ day, start, end });
      const dKey = `${staffId}:${day}`;
      teacherDailyCount.set(dKey, (teacherDailyCount.get(dKey) ?? 0) + 1);
      if (!teacherDaysSet.has(staffId)) teacherDaysSet.set(staffId, new Set());
      teacherDaysSet.get(staffId)!.add(day);
    }
    if (!sectionBookings.has(sectionId)) sectionBookings.set(sectionId, []);
    sectionBookings.get(sectionId)!.push({ day, start, end, subjectId });
    const sKey = `${sectionId}:${subjectId}`;
    teacherSubjectWeekCount.set(sKey, (teacherSubjectWeekCount.get(sKey) ?? 0) + 1);
  };

  for (const ex of existingSlots) {
    addBooking(
      ex.staffId,
      ex.sectionId,
      ex.subjectId,
      ex.dayOfWeek,
      ex.startTime,
      ex.endTime
    );
  }

  const isTeacherFree = (
    staffId: string,
    day: string,
    start: string,
    end: string
  ): boolean => {
    const count = teacherDailyCount.get(`${staffId}:${day}`) ?? 0;
    if (count >= TEACHER_DAILY_MAX) return false;
    const list = teacherBookings.get(staffId) ?? [];
    return !list.some(
      (b) => b.day === day && intervalsOverlap(b.start, b.end, start, end)
    );
  };

  const isSectionFree = (
    sectionId: string,
    day: string,
    start: string,
    end: string
  ): boolean => {
    const list = sectionBookings.get(sectionId) ?? [];
    return !list.some(
      (b) => b.day === day && intervalsOverlap(b.start, b.end, start, end)
    );
  };

  // Build candidate (section, subject, teacher) tasks for target level
  interface SectionTarget {
    cls: GeneratorClass;
    section: { id: string; name: string };
    shift: ShiftSchedule;
    candidates: { subjectId: string; staffId: string; isClassTeacher: boolean }[];
  }

  const sectionTargets: SectionTarget[] = [];

  for (const cls of targetClasses) {
    const shift = getShiftForClass(cls.name, cls.level);
    const allowedNames = getAllowedSectionNames(
      cls.name,
      cls.level,
      cls.sections.map((s) => s.name)
    );
    const activeSections = cls.sections.filter((s) =>
      allowedNames.includes(s.name.toUpperCase())
    );

    if (activeSections.length === 0) {
      warnings.push(`${cls.name} has no matching active section (${shift.defaultSections.join(", ")}).`);
      continue;
    }

    for (const section of activeSections) {
      const secAssignments = assignments.filter(
        (a) => a.classId === cls.id && a.sectionId === section.id
      );

      const candidates: {
        subjectId: string;
        staffId: string;
        isClassTeacher: boolean;
      }[] = [];

      const seenPair = new Set<string>();
      for (const a of secAssignments) {
        if (a.subjectId) {
          const k = `${a.subjectId}:${a.staffId}`;
          if (!seenPair.has(k)) {
            seenPair.add(k);
            candidates.push({
              subjectId: a.subjectId,
              staffId: a.staffId,
              isClassTeacher: a.isClassTeacher,
            });
          }
        } else {
          // Class teacher / general assignment can cover class subjects
          for (const sub of cls.subjects) {
            const k = `${sub.id}:${a.staffId}`;
            if (!seenPair.has(k)) {
              seenPair.add(k);
              candidates.push({
                subjectId: sub.id,
                staffId: a.staffId,
                isClassTeacher: a.isClassTeacher,
              });
            }
          }
        }
      }

      if (candidates.length === 0) {
        warnings.push(
          `${cls.name} Section ${section.name}: no teacher assignments found. Assign teachers under Teachers & Staff first.`
        );
      }

      sectionTargets.push({ cls, section, shift, candidates });
    }
  }

  let unfilledCount = 0;
  const levelTeacherIds = new Set<string>();

  // Schedule day by day, period by period — MRV-like rotation so teachers get balanced 3–4/day
  for (const day of ROUTINE_DAYS) {
    // Track last subject assigned to each section today (to avoid consecutive duplicate subjects)
    const lastSubjectBySection = new Map<string, string>();
    const subjectsTodayBySection = new Map<string, Map<string, number>>();

    // Slightly rotate section order across days for fairness
    const dayIdx = ROUTINE_DAYS.indexOf(day);
    const orderedSections = [
      ...sectionTargets.slice(dayIdx % Math.max(1, sectionTargets.length)),
      ...sectionTargets.slice(0, dayIdx % Math.max(1, sectionTargets.length)),
    ];

    // Assume max 6 periods per shift
    for (let pIdx = 0; pIdx < 6; pIdx += 1) {
      for (const target of orderedSections) {
        const period = target.shift.periods[pIdx];
        if (!period) continue;

        if (!isSectionFree(target.section.id, day, period.startTime, period.endTime)) {
          continue;
        }

        const todaySubMap =
          subjectsTodayBySection.get(target.section.id) ?? new Map<string, number>();
        const lastSub = lastSubjectBySection.get(target.section.id);

        // Filter candidates whose teacher is free & under daily max (4)
        const feasible = target.candidates.filter((c) =>
          isTeacherFree(c.staffId, day, period.startTime, period.endTime)
        );

        if (feasible.length === 0) {
          unfilledCount += 1;
          continue;
        }

        // Score candidates: strongly prefer
        // 1) teacher below minimum target (3/day) so workload balances in 3–4 range
        // 2) subject NOT already taught today in this section (variety)
        // 3) subject NOT immediately previous period (no back-to-back)
        // 4) lower total weekly count for this (section, subject)
        // 5) class teacher gets slight preference for Period 1
        feasible.sort((a, b) => {
          const loadA = teacherDailyCount.get(`${a.staffId}:${day}`) ?? 0;
          const loadB = teacherDailyCount.get(`${b.staffId}:${day}`) ?? 0;

          const underMinA = loadA < TEACHER_DAILY_MIN_TARGET ? 0 : 1;
          const underMinB = loadB < TEACHER_DAILY_MIN_TARGET ? 0 : 1;
          if (underMinA !== underMinB) return underMinA - underMinB;

          const subTodayA = todaySubMap.get(a.subjectId) ?? 0;
          const subTodayB = todaySubMap.get(b.subjectId) ?? 0;
          if (subTodayA !== subTodayB) return subTodayA - subTodayB;

          const backToBackA = a.subjectId === lastSub ? 1 : 0;
          const backToBackB = b.subjectId === lastSub ? 1 : 0;
          if (backToBackA !== backToBackB) return backToBackA - backToBackB;

          const weekA =
            teacherSubjectWeekCount.get(`${target.section.id}:${a.subjectId}`) ?? 0;
          const weekB =
            teacherSubjectWeekCount.get(`${target.section.id}:${b.subjectId}`) ?? 0;
          if (weekA !== weekB) return weekA - weekB;

          if (pIdx === 0 && a.isClassTeacher !== b.isClassTeacher) {
            return a.isClassTeacher ? -1 : 1;
          }

          return loadA - loadB;
        });

        const chosen = feasible[0];
        generated.push({
          classId: target.cls.id,
          sectionId: target.section.id,
          subjectId: chosen.subjectId,
          staffId: chosen.staffId,
          dayOfWeek: day,
          startTime: period.startTime,
          endTime: period.endTime,
        });

        addBooking(
          chosen.staffId,
          target.section.id,
          chosen.subjectId,
          day,
          period.startTime,
          period.endTime
        );
        levelTeacherIds.add(chosen.staffId);
        lastSubjectBySection.set(target.section.id, chosen.subjectId);
        todaySubMap.set(
          chosen.subjectId,
          (todaySubMap.get(chosen.subjectId) ?? 0) + 1
        );
        subjectsTodayBySection.set(target.section.id, todaySubMap);
      }
    }
  }

  // Compute daily workload summary per teacher in this level
  const teacherLoadSummary = Array.from(levelTeacherIds).map((staffId) => {
    const dailyLoads = ROUTINE_DAYS.map(
      (day) => teacherDailyCount.get(`${staffId}:${day}`) ?? 0
    );
    const minDaily = Math.min(...dailyLoads);
    const maxDaily = Math.max(...dailyLoads);
    const totalWeekly = dailyLoads.reduce((a, b) => a + b, 0);
    const belowTargetDays = dailyLoads.filter(
      (c) => c < TEACHER_DAILY_MIN_TARGET
    ).length;
    return { staffId, minDaily, maxDaily, totalWeekly, belowTargetDays };
  });

  if (unfilledCount > 0) {
    warnings.push(
      `${unfilledCount} period slot(s) could not be filled without violating teacher overlap or the ${TEACHER_DAILY_MAX}/day limit.`
    );
  }

  return {
    slots: generated,
    unfilledCount,
    warnings,
    teacherLoadSummary,
  };
}
