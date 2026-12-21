"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";
import type { EducationLevel } from "@/generated/prisma/enums";

// ============================================================================
// EDUCATION LEVEL ON CLASS (PRIMARY / SECONDARY / HIGHER_SECONDARY)
// ============================================================================

export async function updateClassLevelAction(input: {
  classId: string;
  level: EducationLevel;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z
    .object({
      classId: z.string().uuid(),
      level: z.enum(["PRIMARY", "SECONDARY", "HIGHER_SECONDARY"]),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };

  const cls = await prisma.schoolClass.findFirst({
    where: { id: parsed.data.classId, schoolId: actor.schoolId },
    select: { id: true, name: true },
  });
  if (!cls) return { ok: false, error: "Class not found" };

  await prisma.$transaction([
    prisma.schoolClass.update({
      where: { id: cls.id },
      data: { level: parsed.data.level },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "CLASS_LEVEL_UPDATED",
        entityType: "SchoolClass",
        entityId: cls.id,
        metadata: { name: cls.name, level: parsed.data.level },
      },
    }),
  ]);

  revalidatePath("/principal/academics");
  revalidatePath("/principal/groups");
  revalidatePath("/principal/credentials");
  return { ok: true };
}

// ============================================================================
// ACADEMIC GROUPS / DEPARTMENTS (SCIENCE, HUMANITIES, BUSINESS STUDIES, ETC.)
// ============================================================================

const groupSchema = z.object({
  code: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(60),
  nameBn: z.string().trim().max(80).optional().or(z.literal("")),
});

export async function createAcademicGroupAction(input: z.infer<typeof groupSchema>) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = groupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid group" };
  }

  try {
    const group = await prisma.academicGroup.create({
      data: {
        schoolId: actor.schoolId,
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        nameBn: parsed.data.nameBn || null,
      },
      select: { id: true },
    });

    await prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "ACADEMIC_GROUP_CREATED",
        entityType: "AcademicGroup",
        entityId: group.id,
        metadata: { code: parsed.data.code.toUpperCase(), name: parsed.data.name },
      },
    });

    revalidatePath("/principal/groups");
    revalidatePath("/principal/academics");
    return { ok: true, id: group.id };
  } catch {
    return { ok: false, error: "A department/group with that code already exists." };
  }
}

export async function deleteAcademicGroupAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid group id" };
  }

  const existing = await prisma.academicGroup.findFirst({
    where: { id, schoolId: actor.schoolId },
    select: { id: true, name: true },
  });
  if (!existing) return { ok: false, error: "Group not found" };

  await prisma.$transaction([
    prisma.academicGroup.delete({ where: { id: existing.id } }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "ACADEMIC_GROUP_DELETED",
        entityType: "AcademicGroup",
        entityId: existing.id,
        metadata: { name: existing.name },
      },
    }),
  ]);

  revalidatePath("/principal/groups");
  revalidatePath("/principal/academics");
  return { ok: true };
}

// ============================================================================
// SESSION PROMOTION WIZARD (BULK PROMOTE STUDENTS TO NEXT SESSION/CLASS)
// ============================================================================

const promoteSchema = z.object({
  fromSessionId: z.string().uuid(),
  fromClassId: z.string().uuid(),
  toSessionId: z.string().uuid(),
  toClassId: z.string().uuid(),
  toSectionId: z.string().uuid(),
  toGroupId: z.string().uuid().optional().or(z.literal("")),
});

export async function promoteClassStudentsAction(input: z.infer<typeof promoteSchema>) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = promoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Select valid source and target session, class, and section." };
  }

  const d = parsed.data;
  if (d.fromSessionId === d.toSessionId && d.fromClassId === d.toClassId) {
    return { ok: false, error: "Target session or class must differ from the source." };
  }

  const [targetSection, sourceEnrollments] = await Promise.all([
    prisma.section.findFirst({
      where: { id: d.toSectionId, schoolId: actor.schoolId, classId: d.toClassId },
      select: { id: true },
    }),
    prisma.enrollment.findMany({
      where: {
        schoolId: actor.schoolId,
        sessionId: d.fromSessionId,
        classId: d.fromClassId,
        isActive: true,
        student: { status: "ACTIVE" },
      },
      orderBy: [{ sectionId: "asc" }, { rollNumber: "asc" }],
      select: { id: true, studentId: true },
    }),
  ]);

  if (!targetSection) return { ok: false, error: "Target section not found." };
  if (sourceEnrollments.length === 0) {
    return { ok: false, error: "No active students found in the selected source class." };
  }

  const promotedCount = await prisma.$transaction(async (tx) => {
    const existingTarget = await tx.enrollment.findMany({
      where: {
        schoolId: actor.schoolId,
        sessionId: d.toSessionId,
        studentId: { in: sourceEnrollments.map((e) => e.studentId) },
      },
      select: { studentId: true },
    });
    const alreadyEnrolled = new Set(existingTarget.map((e) => e.studentId));

    const lastRollRow = await tx.enrollment.findFirst({
      where: {
        schoolId: actor.schoolId,
        sessionId: d.toSessionId,
        classId: d.toClassId,
        sectionId: d.toSectionId,
      },
      orderBy: { rollNumber: "desc" },
      select: { rollNumber: true },
    });

    let nextRoll = (lastRollRow?.rollNumber ?? 0) + 1;
    let count = 0;

    for (const enr of sourceEnrollments) {
      if (alreadyEnrolled.has(enr.studentId)) continue;

      await tx.enrollment.create({
        data: {
          schoolId: actor.schoolId,
          studentId: enr.studentId,
          sessionId: d.toSessionId,
          classId: d.toClassId,
          sectionId: d.toSectionId,
          groupId: d.toGroupId || null,
          rollNumber: nextRoll,
          isActive: true,
        },
      });
      nextRoll += 1;
      count += 1;
    }

    await tx.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "STUDENTS_BULK_PROMOTED",
        entityType: "Enrollment",
        metadata: {
          fromSessionId: d.fromSessionId,
          fromClassId: d.fromClassId,
          toSessionId: d.toSessionId,
          toClassId: d.toClassId,
          promotedCount: count,
        },
      },
    });

    return count;
  });

  revalidatePath("/principal/students");
  revalidatePath("/principal/groups");
  revalidatePath("/principal");
  return { ok: true, promotedCount };
}

// ============================================================================
// BULK CSV STUDENT IMPORT (DRY-RUN SAFE FORMAT: fullName,roll,gender,guardianName,guardianPhone)
// ============================================================================

const bulkImportSchema = z.object({
  sessionId: z.string().uuid(),
  classId: z.string().uuid(),
  sectionId: z.string().uuid(),
  groupId: z.string().uuid().optional().or(z.literal("")),
  csvText: z.string().trim().min(3, "Paste at least one student row").max(100000),
});

export async function bulkImportStudentsCsvAction(input: z.infer<typeof bulkImportSchema>) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = bulkImportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid CSV input" };
  }

  const d = parsed.data;
  const section = await prisma.section.findFirst({
    where: { id: d.sectionId, schoolId: actor.schoolId, classId: d.classId },
    select: { id: true },
  });
  if (!section) return { ok: false, error: "Target section not found." };

  const rawLines = d.csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Skip optional header row
  const lines =
    rawLines[0]?.toLowerCase().includes("fullname") ||
    rawLines[0]?.toLowerCase().includes("name,")
      ? rawLines.slice(1)
      : rawLines;

  if (lines.length === 0) {
    return { ok: false, error: "No data rows found in CSV." };
  }
  if (lines.length > 300) {
    return { ok: false, error: "Import up to 300 students per batch." };
  }

  const errors: string[] = [];
  let importedCount = 0;

  await prisma.$transaction(async (tx) => {
    const lastRollRow = await tx.enrollment.findFirst({
      where: {
        schoolId: actor.schoolId,
        sessionId: d.sessionId,
        classId: d.classId,
        sectionId: d.sectionId,
      },
      orderBy: { rollNumber: "desc" },
      select: { rollNumber: true },
    });
    let nextRoll = (lastRollRow?.rollNumber ?? 0) + 1;

    for (let i = 0; i < lines.length; i += 1) {
      const cols = lines[i].split(",").map((c) => c.trim());
      const fullName = cols[0];
      const parsedRoll = cols[1] ? Number(cols[1]) : nextRoll;
      const gender = cols[2]?.toUpperCase() || null;
      const guardianName = cols[3] || "";
      const guardianPhone = (cols[4] || "").replace(/[^\d+]/g, "");

      if (!fullName || fullName.length < 2) {
        errors.push(`Row ${i + 1}: missing valid student name`);
        continue;
      }

      const rollNumber =
        Number.isInteger(parsedRoll) && parsedRoll > 0 ? parsedRoll : nextRoll;
      const studentCode = `STU-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;

      try {
        const student = await tx.student.create({
          data: {
            schoolId: actor.schoolId,
            studentCode,
            fullName,
            gender:
              gender === "MALE" || gender === "FEMALE" || gender === "OTHER"
                ? gender
                : null,
            status: "ACTIVE",
          },
          select: { id: true },
        });

        await tx.enrollment.create({
          data: {
            schoolId: actor.schoolId,
            studentId: student.id,
            sessionId: d.sessionId,
            classId: d.classId,
            sectionId: d.sectionId,
            groupId: d.groupId || null,
            rollNumber,
            isActive: true,
          },
        });

        if (guardianName && guardianPhone.length >= 7) {
          let guardian = await tx.guardian.findFirst({
            where: { schoolId: actor.schoolId, phone: guardianPhone },
            select: { id: true },
          });
          if (!guardian) {
            guardian = await tx.guardian.create({
              data: {
                schoolId: actor.schoolId,
                fullName: guardianName,
                phone: guardianPhone,
              },
              select: { id: true },
            });
          }
          await tx.guardianStudent.create({
            data: {
              schoolId: actor.schoolId,
              guardianId: guardian.id,
              studentId: student.id,
              isPrimary: true,
              isVerified: true,
              verifiedAt: new Date(),
            },
          });
        }

        nextRoll = Math.max(nextRoll + 1, rollNumber + 1);
        importedCount += 1;
      } catch {
        errors.push(`Row ${i + 1} (${fullName}): duplicate roll number or invalid data`);
      }
    }

    await tx.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "STUDENTS_CSV_IMPORTED",
        entityType: "Enrollment",
        metadata: { importedCount, errorCount: errors.length },
      },
    });
  });

  revalidatePath("/principal/students");
  revalidatePath("/principal/groups");
  revalidatePath("/principal");
  return { ok: true, importedCount, errors };
}
