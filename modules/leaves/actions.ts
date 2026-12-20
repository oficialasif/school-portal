"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";

export async function createLeaveRequestAction(input: {
  studentId: string;
  guardianId: string;
  fromDate: string;
  toDate: string;
  reason: string;
}) {
  const actor = await requireSchoolActionRole(["GUARDIAN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    studentId: z.string().uuid(),
    guardianId: z.string().uuid(),
    fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.string().trim().min(3).max(400),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid leave request" };
  }

  if (parsed.data.fromDate > parsed.data.toDate) {
    return { ok: false, error: "End date must be on or after start date" };
  }

  const schoolId = actor.schoolId;

  // Derive guardian identity from the signed-in user rather than trusting client guardianId
  const guardian = await prisma.guardian.findFirst({
    where: { schoolId, userId: actor.userId },
  });
  if (!guardian) {
    return { ok: false, error: "Guardian profile not linked to this account" };
  }

  const link = await prisma.guardianStudent.findFirst({
    where: {
      schoolId,
      studentId: parsed.data.studentId,
      guardianId: guardian.id,
      isVerified: true,
    },
  });
  if (!link) return { ok: false, error: "Verified guardian link required" };

  await prisma.leaveRequest.create({
    data: {
      schoolId,
      studentId: parsed.data.studentId,
      guardianId: guardian.id,
      fromDate: new Date(`${parsed.data.fromDate}T00:00:00.000Z`),
      toDate: new Date(`${parsed.data.toDate}T00:00:00.000Z`),
      reason: parsed.data.reason,
      status: "PENDING",
    },
  });

  revalidatePath("/guardian/leave");
  revalidatePath("/principal/audit");
  revalidatePath("/principal");
  return { ok: true };
}

export async function updateLeaveStatusAction(input: {
  leaveId: string;
  status: "APPROVED" | "REJECTED";
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    leaveId: z.string().uuid(),
    status: z.enum(["APPROVED", "REJECTED"]),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid status" };

  const schoolId = actor.schoolId;
  const leave = await prisma.leaveRequest.findFirst({
    where: { id: parsed.data.leaveId, schoolId },
    include: { guardian: { select: { userId: true } }, student: { select: { fullName: true } } },
  });
  if (!leave) return { ok: false, error: "Leave request not found" };

  await prisma.$transaction([
    prisma.leaveRequest.update({
      where: { id: leave.id },
      data: { status: parsed.data.status },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: `LEAVE_${parsed.data.status}`,
        entityType: "LeaveRequest",
        entityId: leave.id,
      },
    }),
  ]);

  if (leave.guardian.userId) {
    await prisma.notification
      .create({
        data: {
          schoolId,
          userId: leave.guardian.userId,
          title: `Leave ${parsed.data.status.toLowerCase()} for ${leave.student.fullName}`,
          href: "/guardian/leave",
        },
      })
      .catch(() => {});
  }

  revalidatePath("/guardian/leave");
  revalidatePath("/principal/audit");
  revalidatePath("/principal");
  return { ok: true };
}
