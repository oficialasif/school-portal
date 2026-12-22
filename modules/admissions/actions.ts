"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";
import type { AdmissionStatus } from "@/generated/prisma/enums";

function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, "");
}

function generateTrackingCode(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `ADM-${year}-${suffix}`;
}

// ============================================================================
// PUBLIC ACTIONS (NO AUTH — STRICTLY VALIDATED)
// ============================================================================

const submitApplicationSchema = z.object({
  cycleId: z.string().uuid(),
  studentName: z.string().trim().min(2, "Enter student full name").max(120),
  studentNameBn: z.string().trim().max(120).optional().or(z.literal("")),
  dateOfBirth: z.string().trim().optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  previousSchool: z.string().trim().max(160).optional().or(z.literal("")),
  previousResult: z.string().trim().max(80).optional().or(z.literal("")),
  guardianName: z.string().trim().min(2, "Enter guardian name").max(120),
  guardianPhone: z.string().trim().min(7, "Enter a valid phone number").max(25),
  guardianEmail: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  documentUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "Document link must start with https:// or http://" }
    ),
});

export async function submitAdmissionApplicationAction(
  input: z.infer<typeof submitApplicationSchema>
) {
  const clientIp = getClientIpFromHeaders(await headers());
  const limit = checkRateLimit(clientIp, {
    namespace: "action:admission:submit",
    limit: 5,
    windowMs: 10 * 60_000,
  });
  if (!limit.allowed) {
    return {
      ok: false,
      error: "Too many applications submitted from this network. Please try again later.",
    };
  }

  const parsed = submitApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid application data" };
  }

  const d = parsed.data;
  const cycle = await prisma.admissionCycle.findFirst({
    where: {
      id: d.cycleId,
      isPublished: true,
      school: { isActive: true, isPublicListed: true },
    },
    select: {
      id: true,
      schoolId: true,
      opensAt: true,
      closesAt: true,
      title: true,
      school: { select: { slug: true, name: true } },
    },
  });

  if (!cycle) {
    return { ok: false, error: "Admission cycle is not available." };
  }

  const now = new Date();
  if (now < cycle.opensAt) {
    return { ok: false, error: "This admission cycle has not opened yet." };
  }
  if (now > cycle.closesAt) {
    return { ok: false, error: "The application deadline for this admission cycle has passed." };
  }

  const dob = d.dateOfBirth ? new Date(d.dateOfBirth) : null;
  if (dob && Number.isNaN(dob.getTime())) {
    return { ok: false, error: "Enter a valid date of birth." };
  }

  const trackingCode = generateTrackingCode();
  const normalizedPhone = normalizePhone(d.guardianPhone);

  const application = await prisma.admissionApplication.create({
    data: {
      schoolId: cycle.schoolId,
      cycleId: cycle.id,
      trackingCode,
      studentName: d.studentName,
      studentNameBn: d.studentNameBn || null,
      dateOfBirth: dob,
      gender: d.gender ?? null,
      previousSchool: d.previousSchool || null,
      previousResult: d.previousResult || null,
      guardianName: d.guardianName,
      guardianPhone: normalizedPhone,
      guardianEmail: d.guardianEmail || null,
      documentUrl: d.documentUrl || null,
      status: "SUBMITTED",
    },
    select: { id: true, trackingCode: true },
  });

  revalidatePath("/principal/admissions");
  revalidatePath(`/schools/${cycle.school.slug}`);

  return {
    ok: true,
    trackingCode: application.trackingCode,
    schoolName: cycle.school.name,
    cycleTitle: cycle.title,
  };
}

export async function trackAdmissionApplicationAction(input: {
  trackingCode: string;
  guardianPhone: string;
}) {
  const clientIp = getClientIpFromHeaders(await headers());
  const limit = checkRateLimit(clientIp, {
    namespace: "action:admission:track",
    limit: 15,
    windowMs: 5 * 60_000,
  });
  if (!limit.allowed) {
    return {
      ok: false,
      error: "Too many tracking attempts. Please wait a few minutes before trying again.",
    };
  }

  const parsed = z
    .object({
      trackingCode: z.string().trim().min(5).max(32),
      guardianPhone: z.string().trim().min(7).max(25),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Enter both tracking code and guardian phone number." };
  }

  const code = parsed.data.trackingCode.toUpperCase();
  const phone = normalizePhone(parsed.data.guardianPhone);

  const app = await prisma.admissionApplication.findFirst({
    where: { trackingCode: code, guardianPhone: phone },
    select: {
      trackingCode: true,
      studentName: true,
      status: true,
      reviewNote: true,
      documentUrl: true,
      feePaid: true,
      createdAt: true,
      reviewedAt: true,
      school: { select: { name: true, slug: true, eiin: true } },
      cycle: {
        select: {
          title: true,
          feePaisa: true,
          requirements: true,
          schoolClass: { select: { name: true } },
          session: { select: { name: true } },
        },
      },
    },
  });

  if (!app) {
    return {
      ok: false,
      error: "No application matched that tracking code and phone number.",
    };
  }

  return {
    ok: true,
    application: {
      trackingCode: app.trackingCode,
      studentName: app.studentName,
      status: app.status,
      reviewNote: app.reviewNote,
      documentUrl: app.documentUrl,
      requirements: app.cycle.requirements,
      feePaid: app.feePaid,
      submittedAt: app.createdAt.toISOString().slice(0, 10),
      reviewedAt: app.reviewedAt?.toISOString().slice(0, 10) ?? null,
      schoolName: app.school.name,
      schoolSlug: app.school.slug,
      eiin: app.school.eiin,
      cycleTitle: app.cycle.title,
      className: app.cycle.schoolClass.name,
      sessionName: app.cycle.session.name,
      feePaisa: app.cycle.feePaisa,
    },
  };
}

// ============================================================================
// PRINCIPAL ACTIONS
// ============================================================================

const createCycleSchema = z
  .object({
    sessionId: z.string().uuid(),
    classId: z.string().uuid(),
    title: z.string().trim().min(3).max(120),
    seatLimit: z.number().int().min(1).max(2000),
    feeTaka: z.number().min(0).max(500000).default(0),
    opensAt: z.string().trim().min(1),
    closesAt: z.string().trim().min(1),
    requirements: z.string().trim().max(1000).optional().or(z.literal("")),
    isPublished: z.boolean().default(true),
  })
  .refine((d) => new Date(d.closesAt) > new Date(d.opensAt), {
    message: "Close date must be after open date",
    path: ["closesAt"],
  });

export async function createAdmissionCycleAction(input: z.infer<typeof createCycleSchema>) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  const parsed = createCycleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid admission cycle" };
  }

  const d = parsed.data;
  const [session, cls, school] = await Promise.all([
    prisma.academicSession.findFirst({ where: { id: d.sessionId, schoolId: actor.schoolId } }),
    prisma.schoolClass.findFirst({ where: { id: d.classId, schoolId: actor.schoolId } }),
    prisma.school.findUnique({ where: { id: actor.schoolId }, select: { slug: true } }),
  ]);

  if (!session || !cls) {
    return { ok: false, error: "Selected session or class was not found in your school." };
  }

  const feePaisa = Math.round(d.feeTaka * 100);

  const cycle = await prisma.admissionCycle.create({
    data: {
      schoolId: actor.schoolId,
      sessionId: session.id,
      classId: cls.id,
      title: d.title,
      seatLimit: d.seatLimit,
      feePaisa,
      opensAt: new Date(d.opensAt),
      closesAt: new Date(d.closesAt),
      requirements: d.requirements || null,
      isPublished: d.isPublished,
    },
    select: { id: true },
  });

  await prisma.auditLog.create({
    data: {
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: "ADMISSION_CYCLE_CREATED",
      entityType: "AdmissionCycle",
      entityId: cycle.id,
      metadata: { title: d.title, classId: cls.id, seatLimit: d.seatLimit },
    },
  });

  revalidatePath("/principal/admissions");
  if (school) {
    revalidatePath(`/schools/${school.slug}`);
    revalidatePath(`/schools/${school.slug}/apply`);
  }
  return { ok: true, id: cycle.id };
}

export async function toggleAdmissionCycleAction(input: {
  cycleId: string;
  isPublished: boolean;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  if (!z.string().uuid().safeParse(input.cycleId).success) {
    return { ok: false, error: "Invalid cycle id" };
  }

  const existing = await prisma.admissionCycle.findFirst({
    where: { id: input.cycleId, schoolId: actor.schoolId },
    select: { id: true, school: { select: { slug: true } } },
  });
  if (!existing) return { ok: false, error: "Admission cycle not found" };

  await prisma.admissionCycle.update({
    where: { id: existing.id },
    data: { isPublished: input.isPublished },
  });

  revalidatePath("/principal/admissions");
  revalidatePath(`/schools/${existing.school.slug}`);
  revalidatePath(`/schools/${existing.school.slug}/apply`);
  return { ok: true };
}

export async function reviewAdmissionApplicationAction(input: {
  applicationId: string;
  status: Exclude<AdmissionStatus, "ENROLLED">;
  reviewNote?: string;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  const parsed = z
    .object({
      applicationId: z.string().uuid(),
      status: z.enum(["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "APPROVED", "REJECTED"]),
      reviewNote: z.string().trim().max(500).optional(),
    })
    .safeParse(input);

  if (!parsed.success) return { ok: false, error: "Invalid review input" };

  const existing = await prisma.admissionApplication.findFirst({
    where: { id: parsed.data.applicationId, schoolId: actor.schoolId },
    select: { id: true, status: true, trackingCode: true },
  });
  if (!existing) return { ok: false, error: "Application not found" };
  if (existing.status === "ENROLLED") {
    return { ok: false, error: "Enrolled applications cannot be modified." };
  }

  await prisma.$transaction([
    prisma.admissionApplication.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        reviewNote: parsed.data.reviewNote ?? null,
        reviewedById: actor.userId,
        reviewedAt: new Date(),
      },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "ADMISSION_APPLICATION_REVIEWED",
        entityType: "AdmissionApplication",
        entityId: existing.id,
        metadata: {
          trackingCode: existing.trackingCode,
          from: existing.status,
          to: parsed.data.status,
        },
      },
    }),
  ]);

  revalidatePath("/principal/admissions");
  return { ok: true };
}

export async function enrollApprovedApplicantAction(input: {
  applicationId: string;
  sectionId: string;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false as const, error: "Unauthorized" };

  const parsed = z
    .object({
      applicationId: z.string().uuid(),
      sectionId: z.string().uuid(),
    })
    .safeParse(input);

  if (!parsed.success) return { ok: false as const, error: "Select a valid section to enroll." };

  const result = await prisma.$transaction(async (tx) => {
    const app = await tx.admissionApplication.findFirst({
      where: { id: parsed.data.applicationId, schoolId: actor.schoolId },
      include: { cycle: true },
    });

    if (!app) return { ok: false as const, error: "Application not found" };
    if (app.enrolledStudentId || app.status === "ENROLLED") {
      return { ok: false as const, error: "This applicant is already enrolled." };
    }
    if (app.status !== "APPROVED") {
      return { ok: false as const, error: "Only APPROVED applications can be enrolled." };
    }

    const section = await tx.section.findFirst({
      where: {
        id: parsed.data.sectionId,
        schoolId: actor.schoolId,
        classId: app.cycle.classId,
      },
    });
    if (!section) return { ok: false as const, error: "Section not found for this class." };

    const lastEnrollment = await tx.enrollment.findFirst({
      where: {
        schoolId: actor.schoolId,
        sessionId: app.cycle.sessionId,
        classId: app.cycle.classId,
        sectionId: section.id,
      },
      orderBy: { rollNumber: "desc" },
      select: { rollNumber: true },
    });

    const nextRoll = (lastEnrollment?.rollNumber ?? 0) + 1;
    const studentCode = `STU-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;

    const student = await tx.student.create({
      data: {
        schoolId: actor.schoolId,
        studentCode,
        fullName: app.studentName,
        fullNameBn: app.studentNameBn,
        dateOfBirth: app.dateOfBirth,
        gender: app.gender,
        status: "ACTIVE",
      },
      select: { id: true, studentCode: true },
    });

    await tx.enrollment.create({
      data: {
        schoolId: actor.schoolId,
        studentId: student.id,
        sessionId: app.cycle.sessionId,
        classId: app.cycle.classId,
        sectionId: section.id,
        rollNumber: nextRoll,
        isActive: true,
      },
    });

    let guardian = await tx.guardian.findFirst({
      where: { schoolId: actor.schoolId, phone: app.guardianPhone },
      select: { id: true },
    });

    if (!guardian) {
      guardian = await tx.guardian.create({
        data: {
          schoolId: actor.schoolId,
          fullName: app.guardianName,
          phone: app.guardianPhone,
          email: app.guardianEmail,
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

    await tx.admissionApplication.update({
      where: { id: app.id },
      data: {
        status: "ENROLLED",
        enrolledStudentId: student.id,
        reviewedById: actor.userId,
        reviewedAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "ADMISSION_APPLICANT_ENROLLED",
        entityType: "AdmissionApplication",
        entityId: app.id,
        metadata: {
          trackingCode: app.trackingCode,
          studentId: student.id,
          studentCode: student.studentCode,
          rollNumber: nextRoll,
        },
      },
    });

    return { ok: true as const, studentCode: student.studentCode, rollNumber: nextRoll };
  });

  if (!result.ok) return result;

  revalidatePath("/principal/admissions");
  revalidatePath("/principal/students");
  revalidatePath("/principal");
  return result;
}
