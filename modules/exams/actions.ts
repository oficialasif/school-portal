"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";
import { calculateGrade } from "@/lib/utils/grading";

const VALID_EXAM_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["SUBMITTED"],
  SUBMITTED: ["APPROVED"],
  APPROVED: ["PUBLISHED"],
  PUBLISHED: [],
};

export async function createExamAction(input: {
  classId: string;
  name: string;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    classId: z.string().uuid(),
    name: z.string().trim().min(2).max(80),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid exam" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const cls = await prisma.schoolClass.findFirst({
    where: { id: parsed.data.classId, schoolId },
  });
  if (!cls) return { ok: false, error: "Class not found" };

  try {
    const exam = await prisma.exam.create({
      data: {
        schoolId,
        sessionId: session.id,
        classId: parsed.data.classId,
        name: parsed.data.name,
        status: "DRAFT",
      },
    });
    await prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "EXAM_CREATED",
        entityType: "Exam",
        entityId: exam.id,
        metadata: { name: exam.name },
      },
    });
    revalidatePath("/principal");
    revalidatePath("/principal/exams");
    revalidatePath("/teacher");
    return { ok: true };
  } catch {
    return { ok: false, error: "Exam already exists for this class" };
  }
}

export async function saveMarkAction(input: {
  examId: string;
  enrollmentId: string;
  subjectId: string;
  obtained: number;
}) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    examId: z.string().uuid(),
    enrollmentId: z.string().uuid(),
    subjectId: z.string().uuid(),
    obtained: z.number().int().min(0).max(500),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid mark" };
  }

  const schoolId = actor.schoolId;
  const [exam, subject, enrollment] = await Promise.all([
    prisma.exam.findFirst({ where: { id: parsed.data.examId, schoolId } }),
    prisma.subject.findFirst({ where: { id: parsed.data.subjectId, schoolId } }),
    prisma.enrollment.findFirst({ where: { id: parsed.data.enrollmentId, schoolId } }),
  ]);

  if (!exam || !subject || !enrollment) {
    return { ok: false, error: "Exam, subject, or enrollment not found" };
  }
  if (exam.classId !== subject.classId || exam.classId !== enrollment.classId) {
    return { ok: false, error: "Exam, subject, and student class do not match" };
  }
  if (exam.status === "APPROVED" || exam.status === "PUBLISHED") {
    return { ok: false, error: "Cannot edit marks after approval" };
  }
  if (parsed.data.obtained > subject.maxMarks) {
    return { ok: false, error: `Marks cannot exceed ${subject.maxMarks}` };
  }

  const { grade, gpa } = calculateGrade(parsed.data.obtained, subject.maxMarks);

  await prisma.mark.upsert({
    where: {
      schoolId_examId_enrollmentId_subjectId: {
        schoolId,
        examId: exam.id,
        enrollmentId: enrollment.id,
        subjectId: subject.id,
      },
    },
    update: { obtained: parsed.data.obtained, maxMarks: subject.maxMarks, grade, gpa },
    create: {
      schoolId,
      examId: exam.id,
      enrollmentId: enrollment.id,
      subjectId: subject.id,
      obtained: parsed.data.obtained,
      maxMarks: subject.maxMarks,
      grade,
      gpa,
    },
  });

  revalidatePath("/teacher");
  revalidatePath("/principal");
  return { ok: true, grade, gpa };
}

export async function updateExamStatusAction(input: {
  examId: string;
  status: "SUBMITTED" | "APPROVED" | "PUBLISHED";
}) {
  const schema = z.object({
    examId: z.string().uuid(),
    status: z.enum(["SUBMITTED", "APPROVED", "PUBLISHED"]),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid status" };

  // Teachers may only submit exams; only Principals may approve or publish
  const allowedRoles =
    parsed.data.status === "SUBMITTED"
      ? (["TEACHER", "PRINCIPAL"] as const)
      : (["PRINCIPAL"] as const);

  const actor = await requireSchoolActionRole(allowedRoles);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schoolId = actor.schoolId;
  const exam = await prisma.exam.findFirst({
    where: { id: parsed.data.examId, schoolId },
  });
  if (!exam) return { ok: false, error: "Exam not found" };

  const allowedNext = VALID_EXAM_TRANSITIONS[exam.status] ?? [];
  if (!allowedNext.includes(parsed.data.status)) {
    return {
      ok: false,
      error: `Cannot move exam from ${exam.status} directly to ${parsed.data.status}`,
    };
  }

  await prisma.$transaction([
    prisma.exam.update({
      where: { id: exam.id },
      data: {
        status: parsed.data.status,
        approvedAt:
          parsed.data.status === "APPROVED" ? new Date() : exam.approvedAt,
        publishedAt:
          parsed.data.status === "PUBLISHED" ? new Date() : exam.publishedAt,
      },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: `EXAM_${parsed.data.status}`,
        entityType: "Exam",
        entityId: exam.id,
        metadata: { name: exam.name, from: exam.status, to: parsed.data.status, version: exam.version },
      },
    }),
  ]);

  revalidatePath("/principal");
  revalidatePath("/principal/exams");
  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/student/report-card");
  revalidatePath("/guardian");
  return { ok: true };
}

export async function deleteExamAction(examId: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(examId);
  if (!parsed.success) return { ok: false, error: "Invalid exam ID" };

  const schoolId = actor.schoolId;
  const exam = await prisma.exam.findFirst({
    where: { id: parsed.data, schoolId },
  });
  if (!exam) return { ok: false, error: "Exam not found" };
  if (exam.status !== "DRAFT") {
    return { ok: false, error: "Only draft exams can be deleted" };
  }

  await prisma.$transaction([
    prisma.exam.delete({ where: { id: exam.id } }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "EXAM_DELETED",
        entityType: "Exam",
        entityId: exam.id,
        metadata: { name: exam.name },
      },
    }),
  ]);
  revalidatePath("/principal/exams");
  revalidatePath("/teacher");
  return { ok: true };
}

export async function returnExamToDraftAction(input: {
  examId: string;
  reason?: string;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    examId: z.string().uuid(),
    reason: z.string().trim().max(200).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const schoolId = actor.schoolId;
  const exam = await prisma.exam.findFirst({
    where: { id: parsed.data.examId, schoolId },
  });
  if (!exam) return { ok: false, error: "Exam not found" };

  const nextVersion = exam.status === "PUBLISHED" ? exam.version + 1 : exam.version;

  await prisma.$transaction([
    prisma.exam.update({
      where: { id: exam.id },
      data: {
        status: "DRAFT",
        version: nextVersion,
      },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "EXAM_RETURNED_TO_DRAFT",
        entityType: "Exam",
        entityId: exam.id,
        reason: parsed.data.reason || "Returned for revision",
        metadata: { from: exam.status, nextVersion },
      },
    }),
  ]);

  revalidatePath("/principal/exams");
  revalidatePath("/teacher");
  revalidatePath("/student");
  revalidatePath("/student/report-card");
  revalidatePath("/guardian");
  return { ok: true };
}
