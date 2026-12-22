"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireActionRole, requireSchoolActionRole } from "@/lib/auth/session";
import type { EducationLevel, InstitutionType } from "@/generated/prisma/enums";

const optionalUrlSchema = z
  .string()
  .trim()
  .max(200)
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
    { message: "Website must start with https:// or http://" }
  );

const publicProfileSchema = z.object({
  institutionType: z.enum(["SCHOOL", "COLLEGE", "SCHOOL_AND_COLLEGE"]),
  levels: z
    .array(z.enum(["PRIMARY", "SECONDARY", "HIGHER_SECONDARY"]))
    .min(1, "Select at least one education level"),
  division: z.string().trim().max(60).optional().or(z.literal("")),
  district: z.string().trim().max(60).optional().or(z.literal("")),
  upazila: z.string().trim().max(60).optional().or(z.literal("")),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  website: optionalUrlSchema,
  establishedYear: z
    .number()
    .int()
    .min(1800)
    .max(new Date().getFullYear())
    .nullable()
    .optional(),
  about: z.string().trim().max(1500).optional().or(z.literal("")),
  aboutBn: z.string().trim().max(1500).optional().or(z.literal("")),
  principalName: z.string().trim().max(100).optional().or(z.literal("")),
  principalMessage: z.string().trim().max(800).optional().or(z.literal("")),
  logoUrl: optionalUrlSchema,
  isPublicListed: z.boolean(),
});

export type PublicProfileInput = z.infer<typeof publicProfileSchema>;

export async function updateSchoolPublicProfileAction(input: PublicProfileInput) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = publicProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const data = parsed.data;
  const school = await prisma.school.update({
    where: { id: actor.schoolId },
    data: {
      institutionType: data.institutionType as InstitutionType,
      levels: data.levels as EducationLevel[],
      division: data.division || null,
      district: data.district || null,
      upazila: data.upazila || null,
      address: data.address || null,
      phone: data.phone || null,
      email: data.email || null,
      website: data.website || null,
      establishedYear: data.establishedYear ?? null,
      about: data.about || null,
      aboutBn: data.aboutBn || null,
      principalName: data.principalName || null,
      principalMessage: data.principalMessage || null,
      logoUrl: data.logoUrl || null,
      isPublicListed: data.isPublicListed,
    },
    select: { id: true, slug: true },
  });

  await prisma.auditLog.create({
    data: {
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: "SCHOOL_PUBLIC_PROFILE_UPDATED",
      entityType: "School",
      entityId: school.id,
      metadata: { isPublicListed: data.isPublicListed, institutionType: data.institutionType },
    },
  });

  revalidatePath("/principal/profile");
  revalidatePath("/schools");
  revalidatePath(`/schools/${school.slug}`);
  revalidatePath("/admin/schools");
  return { ok: true, slug: school.slug };
}

const historicalResultSchema = z
  .object({
    year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
    examLabel: z.string().trim().min(2).max(40),
    className: z.string().trim().max(40).optional().or(z.literal("")),
    appearedCount: z.number().int().min(1).max(100000),
    passedCount: z.number().int().min(0).max(100000),
    topGradeCount: z.number().int().min(0).max(100000).nullable().optional(),
    averageGpa: z.number().min(0).max(5).nullable().optional(),
    isPublic: z.boolean().default(true),
  })
  .refine((d) => d.passedCount <= d.appearedCount, {
    message: "Passed count cannot exceed appeared count",
    path: ["passedCount"],
  });

export type HistoricalResultInput = z.infer<typeof historicalResultSchema>;

export async function upsertHistoricalResultAction(input: HistoricalResultInput) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = historicalResultSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid result data" };
  }

  const d = parsed.data;
  const className = d.className ?? "";

  const record = await prisma.historicalResultSummary.upsert({
    where: {
      schoolId_year_examLabel_className: {
        schoolId: actor.schoolId,
        year: d.year,
        examLabel: d.examLabel,
        className,
      },
    },
    update: {
      appearedCount: d.appearedCount,
      passedCount: d.passedCount,
      topGradeCount: d.topGradeCount ?? null,
      averageGpa: d.averageGpa ?? null,
      isPublic: d.isPublic,
    },
    create: {
      schoolId: actor.schoolId,
      year: d.year,
      examLabel: d.examLabel,
      className,
      appearedCount: d.appearedCount,
      passedCount: d.passedCount,
      topGradeCount: d.topGradeCount ?? null,
      averageGpa: d.averageGpa ?? null,
      isPublic: d.isPublic,
    },
    select: { id: true },
  });

  await prisma.auditLog.create({
    data: {
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: "HISTORICAL_RESULT_UPSERTED",
      entityType: "HistoricalResultSummary",
      entityId: record.id,
      metadata: { year: d.year, examLabel: d.examLabel, className },
    },
  });

  const school = await prisma.school.findUnique({
    where: { id: actor.schoolId },
    select: { slug: true },
  });

  revalidatePath("/principal/profile");
  revalidatePath("/schools");
  if (school) revalidatePath(`/schools/${school.slug}`);
  return { ok: true, id: record.id };
}

export async function deleteHistoricalResultAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid record id" };
  }

  const existing = await prisma.historicalResultSummary.findFirst({
    where: { id, schoolId: actor.schoolId },
    select: { id: true, year: true, examLabel: true },
  });
  if (!existing) return { ok: false, error: "Result record not found" };

  await prisma.$transaction([
    prisma.historicalResultSummary.delete({ where: { id: existing.id } }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "HISTORICAL_RESULT_DELETED",
        entityType: "HistoricalResultSummary",
        entityId: existing.id,
        metadata: { year: existing.year, examLabel: existing.examLabel },
      },
    }),
  ]);

  const school = await prisma.school.findUnique({
    where: { id: actor.schoolId },
    select: { slug: true },
  });

  revalidatePath("/principal/profile");
  revalidatePath("/schools");
  if (school) revalidatePath(`/schools/${school.slug}`);
  return { ok: true };
}

export async function updateSchoolDirectoryStatusAction(input: {
  schoolId: string;
  isPublicListed?: boolean;
  isVerified?: boolean;
}) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z
    .object({
      schoolId: z.string().uuid(),
      isPublicListed: z.boolean().optional(),
      isVerified: z.boolean().optional(),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }

  const existing = await prisma.school.findUnique({
    where: { id: parsed.data.schoolId },
    select: { id: true, slug: true, isPublicListed: true, isVerified: true },
  });
  if (!existing) return { ok: false, error: "School not found" };

  const nextVerified = parsed.data.isVerified ?? existing.isVerified;
  const nextListed = parsed.data.isPublicListed ?? existing.isPublicListed;

  await prisma.$transaction([
    prisma.school.update({
      where: { id: existing.id },
      data: {
        isPublicListed: nextListed,
        isVerified: nextVerified,
        verifiedAt: nextVerified && !existing.isVerified ? new Date() : nextVerified ? undefined : null,
      },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: existing.id,
        actorId: actor.userId,
        action: "SCHOOL_DIRECTORY_STATUS_UPDATED",
        entityType: "School",
        entityId: existing.id,
        metadata: { isPublicListed: nextListed, isVerified: nextVerified },
      },
    }),
  ]);

  revalidatePath("/admin/schools");
  revalidatePath("/schools");
  revalidatePath(`/schools/${existing.slug}`);
  return { ok: true };
}
