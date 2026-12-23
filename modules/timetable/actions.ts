"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";
import { safeAttachmentUrlSchema } from "@/lib/validation/url";
import {
  notifySchoolRoles,
  notifySectionStudentsAndGuardians,
} from "@/modules/notifications/internal";

export async function createTimetableEntryAction(input: {
  classId: string;
  sectionId: string;
  subjectId: string;
  staffId?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room?: string;
  attachmentUrl?: string;
  attachmentName?: string;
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
    attachmentUrl: safeAttachmentUrlSchema,
    attachmentName: z.string().trim().max(100).optional(),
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

    const dailyCount = await prisma.timetableEntry.count({
      where: {
        schoolId,
        sessionId: session.id,
        staffId: parsed.data.staffId,
        dayOfWeek: parsed.data.dayOfWeek,
      },
    });
    if (dailyCount >= 4) {
      return {
        ok: false,
        error: `Daily limit reached: this teacher already has 4 classes on ${parsed.data.dayOfWeek}.`,
      };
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
      attachmentUrl: parsed.data.attachmentUrl || null,
      attachmentName: parsed.data.attachmentName || null,
    },
  });

  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  revalidatePath("/principal");
  revalidatePath("/principal/schedules");
  return { ok: true };
}

export async function createHomeworkAction(input: {
  classId: string;
  sectionId: string;
  subjectId: string;
  title: string;
  instructions?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  dueDate: string;
}) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    classId: z.string().uuid(),
    sectionId: z.string().uuid(),
    subjectId: z.string().uuid(),
    title: z.string().trim().min(2).max(140),
    instructions: z.string().trim().max(1500).optional(),
    attachmentUrl: safeAttachmentUrlSchema,
    attachmentName: z.string().trim().max(100).optional(),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid homework" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const [section, subject] = await Promise.all([
    prisma.section.findFirst({
      where: { id: parsed.data.sectionId, classId: parsed.data.classId, schoolId },
    }),
    prisma.subject.findFirst({
      where: { id: parsed.data.subjectId, schoolId },
      select: { name: true },
    }),
  ]);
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
      attachmentUrl: parsed.data.attachmentUrl || null,
      attachmentName: parsed.data.attachmentName || null,
      dueDate: new Date(`${parsed.data.dueDate}T00:00:00.000Z`),
      isPublished: true,
    },
  });

  // Fire-and-forget in-app notification to enrolled students & verified guardians
  await notifySectionStudentsAndGuardians({
    schoolId,
    sessionId: session.id,
    classId: parsed.data.classId,
    sectionId: parsed.data.sectionId,
    title: `New homework: ${parsed.data.title}`,
    body: `${subject?.name ?? "Class"} · Due ${parsed.data.dueDate}`,
  }).catch(() => {});

  revalidatePath("/teacher/homework");
  revalidatePath("/student/routine");
  revalidatePath("/guardian");
  return { ok: true };
}

export async function submitHomeworkAction(input: {
  homeworkId: string;
  answerText?: string;
  attachmentUrl?: string;
  attachmentName?: string;
}) {
  const actor = await requireSchoolActionRole(["STUDENT"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z
    .object({
      homeworkId: z.string().uuid(),
      answerText: z.string().trim().max(4000).optional(),
      attachmentUrl: safeAttachmentUrlSchema,
      attachmentName: z.string().trim().max(100).optional(),
    })
    .refine(
      (v) => Boolean(v.answerText?.trim()) || Boolean(v.attachmentUrl?.trim()),
      { message: "Write plain text answer or provide a Google Drive / file link" }
    );
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid submission" };
  }

  const schoolId = actor.schoolId;
  const student = await prisma.student.findFirst({
    where: { schoolId, userId: actor.userId },
    select: { id: true, fullName: true },
  });
  if (!student) {
    return { ok: false, error: "Student profile not linked to your account" };
  }

  const hw = await prisma.homework.findFirst({
    where: { id: parsed.data.homeworkId, schoolId, isPublished: true },
    select: { id: true, title: true },
  });
  if (!hw) return { ok: false, error: "Homework not found" };

  await prisma.homeworkSubmission.upsert({
    where: {
      schoolId_homeworkId_studentId: {
        schoolId,
        homeworkId: hw.id,
        studentId: student.id,
      },
    },
    update: {
      answerText: parsed.data.answerText || null,
      attachmentUrl: parsed.data.attachmentUrl || null,
      attachmentName: parsed.data.attachmentName || null,
      submittedAt: new Date(),
    },
    create: {
      schoolId,
      homeworkId: hw.id,
      studentId: student.id,
      answerText: parsed.data.answerText || null,
      attachmentUrl: parsed.data.attachmentUrl || null,
      attachmentName: parsed.data.attachmentName || null,
    },
  });

  await notifySchoolRoles({
    schoolId,
    roles: ["TEACHER"],
    title: `Homework submitted: ${hw.title}`,
    body: `${student.fullName} submitted an assignment`,
    href: "/teacher/homework",
  }).catch(() => {});

  revalidatePath("/student/routine");
  revalidatePath("/teacher/homework");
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
  revalidatePath("/principal/schedules");
  revalidatePath("/principal");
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
  revalidatePath("/principal/schedules");
  revalidatePath("/principal");
  return { ok: true };
}
