"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";

const admitStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  fullNameBn: z.string().trim().max(100).optional(),
  studentCode: z.string().trim().min(2).max(30),
  classId: z.string().uuid(),
  sectionId: z.string().uuid(),
  rollNumber: z.number().int().min(1).max(500),
  guardianName: z.string().trim().min(2).max(100),
  guardianPhone: z.string().trim().min(6).max(24),
  relationship: z.enum(["FATHER", "MOTHER", "LOCAL_GUARDIAN", "OTHER"]).default("FATHER"),
});

export async function admitStudentAction(input: z.infer<typeof admitStudentSchema>) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = admitStudentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid admission data" };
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
  if (!section) return { ok: false, error: "Selected section not found" };

  try {
    await prisma.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          schoolId,
          studentCode: parsed.data.studentCode.toUpperCase(),
          fullName: parsed.data.fullName,
          fullNameBn: parsed.data.fullNameBn || null,
          status: "ACTIVE",
        },
      });

      let guardian = await tx.guardian.findFirst({
        where: { schoolId, phone: parsed.data.guardianPhone },
      });

      if (!guardian) {
        guardian = await tx.guardian.create({
          data: {
            schoolId,
            fullName: parsed.data.guardianName,
            phone: parsed.data.guardianPhone,
          },
        });
      }

      await tx.guardianStudent.create({
        data: {
          schoolId,
          guardianId: guardian.id,
          studentId: student.id,
          relationship: parsed.data.relationship,
          isPrimary: true,
          isVerified: true,
          verifiedAt: new Date(),
        },
      });

      await tx.enrollment.create({
        data: {
          schoolId,
          studentId: student.id,
          sessionId: session.id,
          classId: parsed.data.classId,
          sectionId: parsed.data.sectionId,
          rollNumber: parsed.data.rollNumber,
        },
      });

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId: actor.userId,
          action: "STUDENT_ADMITTED",
          entityType: "Student",
          entityId: student.id,
          metadata: {
            studentCode: student.studentCode,
            fullName: student.fullName,
            rollNumber: parsed.data.rollNumber,
            guardianPhone: parsed.data.guardianPhone,
          },
        },
      });
    });

    revalidatePath("/principal");
    revalidatePath("/principal/students");
    revalidatePath("/teacher");
    revalidatePath("/accountant");
    revalidatePath("/student");
    revalidatePath("/guardian");
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Duplicate student code or roll number in this class/section",
    };
  }
}

const createStaffSchema = z.object({
  employeeCode: z.string().trim().min(2).max(30),
  fullName: z.string().trim().min(2).max(100),
  designation: z.string().trim().min(2).max(60),
  phone: z.string().trim().max(24).optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
});

export async function createStaffAction(input: z.infer<typeof createStaffSchema>) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = createStaffSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid staff data" };
  }

  const schoolId = actor.schoolId;

  try {
    await prisma.$transaction(async (tx) => {
      const created = await tx.staffProfile.create({
        data: {
          schoolId,
          employeeCode: parsed.data.employeeCode.toUpperCase(),
          fullName: parsed.data.fullName,
          designation: parsed.data.designation,
          phone: parsed.data.phone || null,
          email: parsed.data.email || null,
        },
      });
      await tx.auditLog.create({
        data: {
          schoolId,
          actorId: actor.userId,
          action: "STAFF_ADDED",
          entityType: "StaffProfile",
          entityId: created.id,
          metadata: { employeeCode: created.employeeCode, fullName: created.fullName },
        },
      });
    });
    revalidatePath("/principal");
    revalidatePath("/principal/staff");
    return { ok: true };
  } catch {
    return { ok: false, error: "Employee code already exists" };
  }
}
