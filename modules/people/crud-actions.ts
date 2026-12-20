"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";

export async function updateStudentStatusAction(input: {
  studentId: string;
  status: "ACTIVE" | "TRANSFERRED" | "GRADUATED" | "SUSPENDED" | "ARCHIVED";
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    studentId: z.string().uuid(),
    status: z.enum(["ACTIVE", "TRANSFERRED", "GRADUATED", "SUSPENDED", "ARCHIVED"]),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid status" };

  const schoolId = actor.schoolId;
  await prisma.$transaction([
    prisma.student.updateMany({
      where: { id: parsed.data.studentId, schoolId },
      data: { status: parsed.data.status },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "STUDENT_STATUS_UPDATED",
        entityType: "Student",
        entityId: parsed.data.studentId,
        metadata: { status: parsed.data.status },
      },
    }),
  ]);

  revalidatePath("/principal/students");
  revalidatePath("/principal");
  return { ok: true };
}

export async function toggleStaffActiveAction(input: {
  staffId: string;
  isActive: boolean;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({ staffId: z.string().uuid(), isActive: z.boolean() });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid staff ID" };

  await prisma.$transaction([
    prisma.staffProfile.updateMany({
      where: { id: parsed.data.staffId, schoolId: actor.schoolId },
      data: { isActive: parsed.data.isActive },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: parsed.data.isActive ? "STAFF_ACTIVATED" : "STAFF_DEACTIVATED",
        entityType: "StaffProfile",
        entityId: parsed.data.staffId,
      },
    }),
  ]);
  revalidatePath("/principal/staff");
  return { ok: true };
}

export async function deleteTeacherAssignmentAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid assignment ID" };

  await prisma.teacherAssignment.deleteMany({
    where: { id: parsed.data, schoolId: actor.schoolId },
  });
  revalidatePath("/principal/staff");
  return { ok: true };
}
