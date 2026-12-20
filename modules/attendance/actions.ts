"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";

const attendanceSubmitSchema = z.object({
  classId: z.string().uuid(),
  sectionId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format"),
  entries: z
    .array(
      z.object({
        enrollmentId: z.string().uuid(),
        status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
      })
    )
    .min(1, "No students in this section"),
});

export async function submitAttendanceAction(
  input: z.infer<typeof attendanceSubmitSchema>
) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = attendanceSubmitSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid attendance" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const section = await prisma.section.findFirst({
    where: {
      id: parsed.data.sectionId,
      classId: parsed.data.classId,
      schoolId,
    },
  });
  if (!section) return { ok: false, error: "Section not found" };

  // Verify every enrollment belongs to this school and section
  const enrollmentIds = parsed.data.entries.map((e) => e.enrollmentId);
  const validEnrollments = await prisma.enrollment.count({
    where: {
      id: { in: enrollmentIds },
      schoolId,
      sessionId: session.id,
      classId: parsed.data.classId,
      sectionId: parsed.data.sectionId,
    },
  });
  if (validEnrollments !== new Set(enrollmentIds).size) {
    return { ok: false, error: "Invalid student enrollment in submission" };
  }

  const attendanceDate = new Date(`${parsed.data.date}T00:00:00.000Z`);

  await prisma.$transaction(async (tx) => {
    const attSession = await tx.attendanceSession.upsert({
      where: {
        schoolId_sessionId_classId_sectionId_attendanceDate: {
          schoolId,
          sessionId: session.id,
          classId: parsed.data.classId,
          sectionId: parsed.data.sectionId,
          attendanceDate,
        },
      },
      update: {
        state: "SUBMITTED",
        submittedAt: new Date(),
        submittedById: actor.userId,
      },
      create: {
        schoolId,
        sessionId: session.id,
        classId: parsed.data.classId,
        sectionId: parsed.data.sectionId,
        attendanceDate,
        state: "SUBMITTED",
        submittedAt: new Date(),
        submittedById: actor.userId,
      },
    });

    for (const entry of parsed.data.entries) {
      await tx.attendanceRecord.upsert({
        where: {
          schoolId_attendanceSessionId_enrollmentId: {
            schoolId,
            attendanceSessionId: attSession.id,
            enrollmentId: entry.enrollmentId,
          },
        },
        update: { status: entry.status },
        create: {
          schoolId,
          attendanceSessionId: attSession.id,
          enrollmentId: entry.enrollmentId,
          status: entry.status,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "ATTENDANCE_SUBMITTED",
        entityType: "AttendanceSession",
        entityId: attSession.id,
        metadata: {
          date: parsed.data.date,
          count: parsed.data.entries.length,
        },
      },
    });
  });

  revalidatePath("/teacher");
  revalidatePath("/principal");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}

export async function correctAttendanceAction(input: {
  recordId: string;
  status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
  reason: string;
}) {
  const actor = await requireSchoolActionRole(["TEACHER", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    recordId: z.string().uuid(),
    status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]),
    reason: z.string().trim().min(3, "Reason is required").max(240),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid correction" };
  }

  const schoolId = actor.schoolId;
  const record = await prisma.attendanceRecord.findFirst({
    where: { id: parsed.data.recordId, schoolId },
  });
  if (!record) return { ok: false, error: "Attendance record not found" };

  await prisma.$transaction([
    prisma.attendanceRecord.update({
      where: { id: record.id },
      data: { status: parsed.data.status, note: parsed.data.reason },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "ATTENDANCE_CORRECTED",
        entityType: "AttendanceRecord",
        entityId: record.id,
        reason: parsed.data.reason,
        metadata: { before: record.status, after: parsed.data.status },
      },
    }),
  ]);

  revalidatePath("/teacher");
  revalidatePath("/principal");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}
