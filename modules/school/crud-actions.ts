"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";

export async function activateSessionAction(sessionId: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(sessionId);
  if (!parsed.success) return { ok: false, error: "Invalid session ID" };
  const schoolId = actor.schoolId;

  const target = await prisma.academicSession.findFirst({
    where: { id: parsed.data, schoolId },
  });
  if (!target) return { ok: false, error: "Session not found" };

  await prisma.$transaction([
    prisma.academicSession.updateMany({
      where: { schoolId },
      data: { isActive: false },
    }),
    prisma.academicSession.updateMany({
      where: { id: parsed.data, schoolId },
      data: { isActive: true },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "SESSION_ACTIVATED",
        entityType: "AcademicSession",
        entityId: parsed.data,
      },
    }),
  ]);

  revalidatePath("/principal/academics");
  revalidatePath("/principal");
  revalidatePath("/teacher");
  return { ok: true };
}

export async function updateClassAction(input: { id: string; name: string }) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(40) });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid class name" };

  try {
    await prisma.schoolClass.updateMany({
      where: { id: parsed.data.id, schoolId: actor.schoolId },
      data: { name: parsed.data.name },
    });
    revalidatePath("/principal/academics");
    revalidatePath("/principal");
    return { ok: true };
  } catch {
    return { ok: false, error: "Class name already exists" };
  }
}

export async function deleteClassAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid class ID" };
  const schoolId = actor.schoolId;

  const used = await prisma.enrollment.count({
    where: { schoolId, classId: parsed.data },
  });
  if (used > 0) return { ok: false, error: "Cannot delete class with enrolled students" };

  await prisma.schoolClass.deleteMany({
    where: { id: parsed.data, schoolId },
  });
  revalidatePath("/principal/academics");
  revalidatePath("/principal");
  return { ok: true };
}

export async function toggleNoticePublishAction(input: { id: string; isPublished: boolean }) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({ id: z.string().uuid(), isPublished: z.boolean() });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid notice" };

  await prisma.notice.updateMany({
    where: { id: parsed.data.id, schoolId: actor.schoolId },
    data: { isPublished: parsed.data.isPublished },
  });
  revalidatePath("/principal/notices");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}

export async function deleteNoticeAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid notice ID" };
  const schoolId = actor.schoolId;

  await prisma.$transaction([
    prisma.notice.deleteMany({
      where: { id: parsed.data, schoolId },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "NOTICE_DELETED",
        entityType: "Notice",
        entityId: parsed.data,
      },
    }),
  ]);
  revalidatePath("/principal/notices");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}
