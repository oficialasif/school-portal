"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";

export async function createTimetableEntryAction(input: {
  classId: string;
  sectionId: string;
  subjectId: string;
  staffId?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room?: string;
}) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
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
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid routine entry" };
  }

  if (parsed.data.startTime >= parsed.data.endTime) {
    return { ok: false, error: "End time must be after start time" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const section = await prisma.section.findFirst({
    where: { id: parsed.data.sectionId, classId: parsed.data.classId, schoolId },
  });
  if (!section) return { ok: false, error: "Section not found" };

  // Check overlapping slot for same section on same day
  const sectionConflict = await prisma.timetableEntry.findFirst({
    where: {
      schoolId,
      sessionId: session.id,
      sectionId: parsed.data.sectionId,
      dayOfWeek: parsed.data.dayOfWeek,
      startTime: { lt: parsed.data.endTime },
      endTime: { gt: parsed.data.startTime },
    },
  });
  if (sectionConflict) {
    return { ok: false, error: "Time conflict: this section already has a class in that slot" };
  }

  // Check overlapping slot for same teacher if provided
  if (parsed.data.staffId) {
    const teacherConflict = await prisma.timetableEntry.findFirst({
      where: {
        schoolId,
        sessionId: session.id,
        staffId: parsed.data.staffId,
        dayOfWeek: parsed.data.dayOfWeek,
        startTime: { lt: parsed.data.endTime },
        endTime: { gt: parsed.data.startTime },
      },
    });
    if (teacherConflict) {
      return { ok: false, error: "Time conflict: selected teacher is already scheduled" };
    }
  }

  await prisma.timetableEntry.create({
    data: {
      schoolId,
      sessionId: session.id,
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

  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  revalidatePath("/principal");
  return { ok: true };
}

export async function createHomeworkAction(input: {
  classId: string;
  sectionId: string;
  subjectId: string;
  title: string;
  instructions?: string;
  dueDate: string;
}) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    classId: z.string().uuid(),
    sectionId: z.string().uuid(),
    subjectId: z.string().uuid(),
    title: z.string().trim().min(2).max(140),
    instructions: z.string().trim().max(800).optional(),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid homework" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const section = await prisma.section.findFirst({
    where: { id: parsed.data.sectionId, classId: parsed.data.classId, schoolId },
  });
  if (!section) return { ok: false, error: "Section not found" };

  await prisma.homework.create({
    data: {
      schoolId,
      sessionId: session.id,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
      subjectId: parsed.data.subjectId,
      title: parsed.data.title,
      instructions: parsed.data.instructions || null,
      dueDate: new Date(`${parsed.data.dueDate}T00:00:00.000Z`),
      isPublished: true,
    },
  });

  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  revalidatePath("/guardian");
  return { ok: true };
}

export async function deleteHomeworkAction(id: string) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid homework ID" };

  await prisma.homework.deleteMany({
    where: { id: parsed.data, schoolId: actor.schoolId },
  });
  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  return { ok: true };
}

export async function deleteTimetableEntryAction(id: string) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid routine ID" };

  await prisma.timetableEntry.deleteMany({
    where: { id: parsed.data, schoolId: actor.schoolId },
  });
  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  return { ok: true };
}
