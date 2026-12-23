"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";
import {
  TEACHER_DAILY_MAX,
  generateLevelRoutine,
} from "@/lib/timetable/generator";
import type { EducationLevel } from "@/generated/prisma/enums";

const levelSchema = z.enum(["PRIMARY", "SECONDARY", "HIGHER_SECONDARY"]);

export async function generateLevelRoutineAction(input: {
  level: EducationLevel;
  replaceExisting?: boolean;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  const parsed = z
    .object({
      level: levelSchema,
      replaceExisting: z.boolean().default(true),
    })
    .safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid level selected." };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) {
    return { ok: false as const, error: "Create and activate an academic session first." };
  }

  const [classes, assignments, existingEntries] = await Promise.all([
    prisma.schoolClass.findMany({
      where: { schoolId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        sections: { where: { isActive: true }, orderBy: { name: "asc" } },
        subjects: { where: { isActive: true }, orderBy: { code: "asc" } },
      },
    }),
    prisma.teacherAssignment.findMany({
      where: { schoolId, sessionId: session.id },
      select: {
        classId: true,
        sectionId: true,
        subjectId: true,
        staffId: true,
        isClassTeacher: true,
      },
    }),
    prisma.timetableEntry.findMany({
      where: { schoolId, sessionId: session.id },
      include: { schoolClass: { select: { level: true } } },
    }),
  ]);

  const targetClasses = classes.filter((c) => c.level === parsed.data.level);
  if (targetClasses.length === 0) {
    return {
      ok: false as const,
      error: `No classes found with level ${parsed.data.level}. Set class levels under Academics or Groups & Tools first.`,
    };
  }

  const keptExisting = parsed.data.replaceExisting
    ? existingEntries.filter((e) => e.schoolClass.level !== parsed.data.level)
    : existingEntries;

  const report = generateLevelRoutine({
    level: parsed.data.level,
    classes: classes.map((c) => ({
      id: c.id,
      name: c.name,
      level: c.level,
      sections: c.sections.map((s) => ({ id: s.id, name: s.name })),
      subjects: c.subjects.map((sub) => ({ id: sub.id, code: sub.code, name: sub.name })),
    })),
    assignments,
    existingSlots: keptExisting.map((e) => ({
      staffId: e.staffId,
      sectionId: e.sectionId,
      subjectId: e.subjectId,
      dayOfWeek: e.dayOfWeek,
      startTime: e.startTime,
      endTime: e.endTime,
    })),
  });

  if (report.slots.length === 0) {
    return {
      ok: false as const,
      error:
        report.warnings[0] ??
        "Could not generate any slots. Assign teachers to classes, sections & subjects first.",
    };
  }

  const targetClassIds = targetClasses.map((c) => c.id);

  await prisma.$transaction(async (tx) => {
    if (parsed.data.replaceExisting) {
      await tx.timetableEntry.deleteMany({
        where: {
          schoolId,
          sessionId: session.id,
          classId: { in: targetClassIds },
        },
      });
    }

    await tx.timetableEntry.createMany({
      data: report.slots.map((slot) => ({
        schoolId,
        sessionId: session.id,
        classId: slot.classId,
        sectionId: slot.sectionId,
        subjectId: slot.subjectId,
        staffId: slot.staffId,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
      })),
    });

    await tx.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "ROUTINE_AUTO_GENERATED",
        entityType: "TimetableEntry",
        metadata: {
          level: parsed.data.level,
          replaceExisting: parsed.data.replaceExisting,
          createdCount: report.slots.length,
          unfilledCount: report.unfilledCount,
        },
      },
    });
  });

  revalidatePath("/principal/schedules");
  revalidatePath("/principal");
  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");

  const minTeacherDaily = report.teacherLoadSummary.length
    ? Math.min(...report.teacherLoadSummary.map((t) => t.minDaily))
    : 0;
  const maxTeacherDaily = report.teacherLoadSummary.length
    ? Math.max(...report.teacherLoadSummary.map((t) => t.maxDaily))
    : 0;

  return {
    ok: true as const,
    createdCount: report.slots.length,
    unfilledCount: report.unfilledCount,
    teacherCount: report.teacherLoadSummary.length,
    minTeacherDaily,
    maxTeacherDaily,
    warnings: report.warnings,
  };
}

export async function updateTimetableEntryAction(input: {
  id: string;
  classId: string;
  sectionId: string;
  subjectId: string;
  staffId?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room?: string;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL", "TEACHER"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  const schema = z.object({
    id: z.string().uuid(),
    classId: z.string().uuid(),
    sectionId: z.string().uuid(),
    subjectId: z.string().uuid(),
    staffId: z.string().uuid().optional().or(z.literal("")),
    dayOfWeek: z.enum(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"]),
    startTime: z.string().regex(/^\d{2}:\d{2}$/),
    endTime: z.string().regex(/^\d{2}:\d{2}$/),
    room: z.string().trim().max(30).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid slot" };
  }

  if (parsed.data.startTime >= parsed.data.endTime) {
    return { ok: false as const, error: "End time must be after start time." };
  }

  const schoolId = actor.schoolId;
  const existing = await prisma.timetableEntry.findFirst({
    where: { id: parsed.data.id, schoolId },
    select: { id: true, sessionId: true },
  });
  if (!existing) return { ok: false as const, error: "Routine entry not found." };

  const sectionConflict = await prisma.timetableEntry.findFirst({
    where: {
      schoolId,
      sessionId: existing.sessionId,
      id: { not: existing.id },
      sectionId: parsed.data.sectionId,
      dayOfWeek: parsed.data.dayOfWeek,
      startTime: { lt: parsed.data.endTime },
      endTime: { gt: parsed.data.startTime },
    },
    select: { id: true },
  });
  if (sectionConflict) {
    return {
      ok: false as const,
      error: "Section conflict: this section already has a class during that time.",
    };
  }

  if (parsed.data.staffId) {
    const teacherConflict = await prisma.timetableEntry.findFirst({
      where: {
        schoolId,
        sessionId: existing.sessionId,
        id: { not: existing.id },
        staffId: parsed.data.staffId,
        dayOfWeek: parsed.data.dayOfWeek,
        startTime: { lt: parsed.data.endTime },
        endTime: { gt: parsed.data.startTime },
      },
      select: { id: true },
    });
    if (teacherConflict) {
      return {
        ok: false as const,
        error: "Teacher overlap: selected teacher is already scheduled in another class at that time.",
      };
    }

    const dailyCount = await prisma.timetableEntry.count({
      where: {
        schoolId,
        sessionId: existing.sessionId,
        id: { not: existing.id },
        staffId: parsed.data.staffId,
        dayOfWeek: parsed.data.dayOfWeek,
      },
    });
    if (dailyCount >= TEACHER_DAILY_MAX) {
      return {
        ok: false as const,
        error: `Daily limit reached: this teacher already has ${TEACHER_DAILY_MAX} classes on ${parsed.data.dayOfWeek}.`,
      };
    }
  }

  await prisma.timetableEntry.update({
    where: { id: existing.id },
    data: {
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
      subjectId: parsed.data.subjectId,
      staffId: parsed.data.staffId || null,
      dayOfWeek: parsed.data.dayOfWeek,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      room: parsed.data.room || null,
    },
  });

  revalidatePath("/principal/schedules");
  revalidatePath("/principal");
  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  return { ok: true as const };
}
