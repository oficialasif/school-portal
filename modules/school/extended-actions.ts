"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";

export async function createAcademicSessionAction(input: {
  name: string;
  startDate: string;
  endDate: string;
  isActive?: boolean;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    name: z.string().trim().min(2).max(30),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    isActive: z.boolean().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid session" };
  }

  if (parsed.data.startDate >= parsed.data.endDate) {
    return { ok: false, error: "End date must be after start date" };
  }

  const schoolId = actor.schoolId;
  try {
    await prisma.$transaction(async (tx) => {
      if (parsed.data.isActive) {
        await tx.academicSession.updateMany({
          where: { schoolId },
          data: { isActive: false },
        });
      }
      await tx.academicSession.create({
        data: {
          schoolId,
          name: parsed.data.name,
          startDate: new Date(`${parsed.data.startDate}T00:00:00.000Z`),
          endDate: new Date(`${parsed.data.endDate}T00:00:00.000Z`),
          isActive: Boolean(parsed.data.isActive),
        },
      });
    });
    revalidatePath("/principal/academics");
    revalidatePath("/principal");
    return { ok: true };
  } catch {
    return { ok: false, error: "Academic session already exists" };
  }
}

export async function createTeacherAssignmentAction(input: {
  staffId: string;
  classId: string;
  sectionId: string;
  subjectId?: string;
  isClassTeacher?: boolean;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    staffId: z.string().uuid(),
    classId: z.string().uuid(),
    sectionId: z.string().uuid(),
    subjectId: z.string().uuid().optional().or(z.literal("")),
    isClassTeacher: z.boolean().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid assignment" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const [staff, section] = await Promise.all([
    prisma.staffProfile.findFirst({ where: { id: parsed.data.staffId, schoolId } }),
    prisma.section.findFirst({
      where: { id: parsed.data.sectionId, classId: parsed.data.classId, schoolId },
    }),
  ]);
  if (!staff || !section) return { ok: false, error: "Staff or section not found" };

  await prisma.teacherAssignment.create({
    data: {
      schoolId,
      sessionId: session.id,
      staffId: parsed.data.staffId,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
      subjectId: parsed.data.subjectId || null,
      isClassTeacher: Boolean(parsed.data.isClassTeacher),
    },
  });

  revalidatePath("/principal/staff");
  return { ok: true };
}
