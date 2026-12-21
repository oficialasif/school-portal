"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";
import { notifySchoolRoles } from "@/modules/notifications/internal";
import type { UserRole } from "@/generated/prisma/enums";

export async function createClassAction(input: {
  name: string;
  nameBn?: string;
  sortOrder?: number;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    name: z.string().trim().min(1).max(40),
    nameBn: z.string().trim().max(60).optional(),
    sortOrder: z.number().int().min(0).max(99).default(0),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid class" };
  }

  const schoolId = actor.schoolId;

  try {
    const created = await prisma.schoolClass.create({
      data: {
        schoolId,
        name: parsed.data.name,
        nameBn: parsed.data.nameBn || null,
        sortOrder: parsed.data.sortOrder,
      },
    });
    await prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "CLASS_CREATED",
        entityType: "SchoolClass",
        entityId: created.id,
        metadata: { name: created.name },
      },
    });
    revalidatePath("/principal");
    revalidatePath("/principal/academics");
    revalidatePath("/teacher");
    return { ok: true, id: created.id };
  } catch {
    return { ok: false, error: "Class already exists" };
  }
}

export async function createSectionAction(input: {
  classId: string;
  name: string;
  capacity?: number;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    classId: z.string().uuid(),
    name: z.string().trim().min(1).max(20),
    capacity: z.number().int().min(1).max(200).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid section" };
  }

  const schoolId = actor.schoolId;

  const cls = await prisma.schoolClass.findFirst({
    where: { id: parsed.data.classId, schoolId },
  });
  if (!cls) return { ok: false, error: "Class not found" };

  try {
    const created = await prisma.section.create({
      data: {
        schoolId,
        classId: cls.id,
        name: parsed.data.name.toUpperCase(),
        capacity: parsed.data.capacity ?? null,
      },
    });
    revalidatePath("/principal");
    revalidatePath("/principal/academics");
    revalidatePath("/teacher");
    return { ok: true, id: created.id };
  } catch {
    return { ok: false, error: "Section already exists in this class" };
  }
}

export async function createSubjectAction(input: {
  classId: string;
  code: string;
  name: string;
  nameBn?: string;
  maxMarks?: number;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    classId: z.string().uuid(),
    code: z.string().trim().min(1).max(20),
    name: z.string().trim().min(1).max(80),
    nameBn: z.string().trim().max(80).optional(),
    maxMarks: z.number().int().min(10).max(500).default(100),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid subject" };
  }

  const schoolId = actor.schoolId;

  const cls = await prisma.schoolClass.findFirst({
    where: { id: parsed.data.classId, schoolId },
  });
  if (!cls) return { ok: false, error: "Class not found" };

  try {
    await prisma.subject.create({
      data: {
        schoolId,
        classId: parsed.data.classId,
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        nameBn: parsed.data.nameBn || null,
        maxMarks: parsed.data.maxMarks,
      },
    });
    revalidatePath("/principal");
    revalidatePath("/principal/academics");
    revalidatePath("/teacher");
    return { ok: true };
  } catch {
    return { ok: false, error: "Subject code already exists for this class" };
  }
}

export async function createNoticeAction(input: {
  title: string;
  body?: string;
  audience: "ALL" | "TEACHERS" | "STUDENTS" | "GUARDIANS";
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    title: z.string().trim().min(2).max(140),
    body: z.string().trim().max(1000).optional(),
    audience: z.enum(["ALL", "TEACHERS", "STUDENTS", "GUARDIANS"]),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid notice" };
  }

  const schoolId = actor.schoolId;
  const created = await prisma.notice.create({
    data: {
      schoolId,
      title: parsed.data.title,
      body: parsed.data.body || null,
      audience: parsed.data.audience,
      isPublished: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      schoolId,
      actorId: actor.userId,
      action: "NOTICE_PUBLISHED",
      entityType: "Notice",
      entityId: created.id,
      metadata: { title: created.title, audience: created.audience },
    },
  });

  const targetRoles: UserRole[] =
    parsed.data.audience === "ALL"
      ? ["TEACHER", "STUDENT", "GUARDIAN", "ACCOUNTANT"]
      : parsed.data.audience === "TEACHERS"
      ? ["TEACHER"]
      : parsed.data.audience === "STUDENTS"
      ? ["STUDENT"]
      : ["GUARDIAN"];

  await notifySchoolRoles({
    schoolId,
    roles: targetRoles,
    title: `Notice: ${created.title}`,
    body: created.body ?? undefined,
    href: parsed.data.audience === "GUARDIANS" ? "/guardian" : "/student",
  }).catch(() => {});

  revalidatePath("/principal");
  revalidatePath("/principal/notices");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}
