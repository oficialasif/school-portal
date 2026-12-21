"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/lib/db/prisma";
import { ensureSiteConfig } from "@/lib/db/context";
import { requireActionRole } from "@/lib/auth/session";
import { passwordSchema } from "@/lib/validation/password";
import { getPresetById, PORTAL_THEME_KEYS } from "@/lib/theme/presets";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Enter a valid hex color (e.g. #FF6B35)");

const portalThemesSchema = z
  .record(z.string(), z.string().optional())
  .optional();

const siteConfigSchema = z.object({
  siteName: z.string().trim().min(2).max(60),
  brandSoft: hexColorSchema,
  brandBright: hexColorSchema,
  brandPrimary: hexColorSchema,
  brandDeep: hexColorSchema,
  portalThemes: portalThemesSchema,
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.string().trim().max(240).optional().or(z.literal("")),
  allowRegistration: z.boolean(),
  enableGuardianPortal: z.boolean(),
  enableStudentPortal: z.boolean(),
  enableOnlinePayments: z.boolean(),
  appVersion: z.string().trim().min(1).max(20),
});

export type SiteConfigInput = z.infer<typeof siteConfigSchema>;

export async function updateSiteConfigAction(input: SiteConfigInput) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = siteConfigSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const current = await ensureSiteConfig();
  const data = parsed.data;

  const cleanPortalThemes: Record<string, string> = {};
  if (data.portalThemes) {
    for (const key of PORTAL_THEME_KEYS) {
      const presetId = data.portalThemes[key];
      if (presetId && getPresetById(presetId)) {
        cleanPortalThemes[key] = presetId;
      }
    }
  }

  await prisma.$transaction([
    prisma.siteConfig.update({
      where: { id: current.id },
      data: {
        siteName: data.siteName,
        brandSoft: data.brandSoft,
        brandBright: data.brandBright,
        brandPrimary: data.brandPrimary,
        brandDeep: data.brandDeep,
        portalThemes: cleanPortalThemes,
        maintenanceMode: data.maintenanceMode,
        maintenanceMessage: data.maintenanceMessage || null,
        allowRegistration: data.allowRegistration,
        enableGuardianPortal: data.enableGuardianPortal,
        enableStudentPortal: data.enableStudentPortal,
        enableOnlinePayments: data.enableOnlinePayments,
        appVersion: data.appVersion,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "SITE_CONFIG_UPDATED",
        entityType: "SiteConfig",
        entityId: current.id,
        metadata: {
          siteName: data.siteName,
          maintenanceMode: data.maintenanceMode,
          appVersion: data.appVersion,
          portalThemes: cleanPortalThemes,
        },
      },
    }),
  ]);

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/themes");
  revalidatePath("/admin/settings");
  revalidatePath("/principal");
  revalidatePath("/teacher");
  revalidatePath("/accountant");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}

const siteThemesSchema = z.object({
  brandSoft: hexColorSchema,
  brandBright: hexColorSchema,
  brandPrimary: hexColorSchema,
  brandDeep: hexColorSchema,
  portalThemes: portalThemesSchema,
});

export type SiteThemesInput = z.infer<typeof siteThemesSchema>;

export async function updateSiteThemesAction(input: SiteThemesInput) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = siteThemesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid theme input" };
  }

  const current = await ensureSiteConfig();
  const data = parsed.data;

  const cleanPortalThemes: Record<string, string> = {};
  if (data.portalThemes) {
    for (const key of PORTAL_THEME_KEYS) {
      const presetId = data.portalThemes[key];
      if (presetId && getPresetById(presetId)) {
        cleanPortalThemes[key] = presetId;
      }
    }
  }

  await prisma.$transaction([
    prisma.siteConfig.update({
      where: { id: current.id },
      data: {
        brandSoft: data.brandSoft,
        brandBright: data.brandBright,
        brandPrimary: data.brandPrimary,
        brandDeep: data.brandDeep,
        portalThemes: cleanPortalThemes,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "SITE_THEMES_UPDATED",
        entityType: "SiteConfig",
        entityId: current.id,
        metadata: { portalThemes: cleanPortalThemes },
      },
    }),
  ]);

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/themes");
  revalidatePath("/principal");
  revalidatePath("/teacher");
  revalidatePath("/accountant");
  revalidatePath("/student");
  revalidatePath("/guardian");
  return { ok: true };
}

const siteSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(60),
  appVersion: z.string().trim().min(1).max(20),
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.string().trim().max(240).optional().or(z.literal("")),
  allowRegistration: z.boolean(),
  enableGuardianPortal: z.boolean(),
  enableStudentPortal: z.boolean(),
  enableOnlinePayments: z.boolean(),
});

export type SiteSettingsInput = z.infer<typeof siteSettingsSchema>;

export async function updateSiteSettingsAction(input: SiteSettingsInput) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings input" };
  }

  const current = await ensureSiteConfig();
  const data = parsed.data;

  await prisma.$transaction([
    prisma.siteConfig.update({
      where: { id: current.id },
      data: {
        siteName: data.siteName,
        appVersion: data.appVersion,
        maintenanceMode: data.maintenanceMode,
        maintenanceMessage: data.maintenanceMessage || null,
        allowRegistration: data.allowRegistration,
        enableGuardianPortal: data.enableGuardianPortal,
        enableStudentPortal: data.enableStudentPortal,
        enableOnlinePayments: data.enableOnlinePayments,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "SITE_SETTINGS_UPDATED",
        entityType: "SiteConfig",
        entityId: current.id,
        metadata: {
          siteName: data.siteName,
          maintenanceMode: data.maintenanceMode,
          appVersion: data.appVersion,
        },
      },
    }),
  ]);

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/settings");
  return { ok: true };
}

function generateTempPassword(): string {
  const token = randomBytes(9).toString("base64url").slice(0, 10);
  return `Pr#${token}9!`;
}

function slugifySchool(name: string, eiin: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "school"}-${eiin.toLowerCase()}`;
}

const issuePrincipalSchema = z.object({
  schoolName: z.string().trim().min(2, "Enter school name").max(120),
  eiin: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{4,16}$/, "EIIN must be 4–16 digits or letters"),
  location: z.string().trim().min(2, "Enter school location").max(140),
  name: z.string().trim().min(2, "Enter Principal name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  oneTimePassword: passwordSchema.optional().or(z.literal("")),
});

export async function issuePrincipalCredentialAction(input: {
  schoolName: string;
  eiin: string;
  location: string;
  name: string;
  email: string;
  oneTimePassword?: string;
}) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = issuePrincipalSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid principal input",
    };
  }

  const normalizedEiin = parsed.data.eiin.toUpperCase();
  const schoolCode = `EIIN-${normalizedEiin}`;

  const existingUser = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existingUser) {
    return { ok: false, error: "Principal email is already registered" };
  }

  const tempPassword =
    parsed.data.oneTimePassword && parsed.data.oneTimePassword.length > 0
      ? parsed.data.oneTimePassword
      : generateTempPassword();

  const passwordHash = await hashPassword(tempPassword);
  const currentYear = String(new Date().getFullYear());

  try {
    const result = await prisma.$transaction(async (tx) => {
    // Reuse school if this EIIN already exists; otherwise create a brand-new School tenant
    let school = await tx.school.findFirst({
      where: {
        OR: [{ eiin: normalizedEiin }, { code: schoolCode }],
      },
    });

    if (!school) {
      school = await tx.school.create({
        data: {
          code: schoolCode,
          slug: slugifySchool(parsed.data.schoolName, normalizedEiin),
          eiin: normalizedEiin,
          name: parsed.data.schoolName,
          location: parsed.data.location,
          email: parsed.data.email,
          principalName: parsed.data.name,
          timezone: "Asia/Dhaka",
          currency: "BDT",
          defaultLanguage: "en",
          isActive: true,
          isPublicListed: true,
        },
      });

      await tx.academicSession.create({
        data: {
          schoolId: school.id,
          name: currentYear,
          startDate: new Date(`${currentYear}-01-01T00:00:00.000Z`),
          endDate: new Date(`${currentYear}-12-31T00:00:00.000Z`),
          isActive: true,
        },
      });
    } else {
      // Enforce strictly one Principal per school — must delete existing Principal first
      const existingPrincipal = await tx.user.findFirst({
        where: { schoolId: school.id, role: "PRINCIPAL" },
        select: { id: true, email: true },
      });
      if (existingPrincipal) {
        throw new Error(
          `This school already has a Principal (${existingPrincipal.email}). Delete the existing Principal first.`
        );
      }

      // Keep school name & location updated when adding a new Principal after deletion
      school = await tx.school.update({
        where: { id: school.id },
        data: {
          name: parsed.data.schoolName,
          eiin: normalizedEiin,
          location: parsed.data.location,
          email: parsed.data.email,
          principalName: parsed.data.name,
          isPublicListed: true,
        },
      });
    }

    const user = await tx.user.create({
      data: {
        schoolId: school.id,
        name: parsed.data.name,
        email: parsed.data.email,
        emailVerified: true,
        role: "PRINCIPAL",
        isActive: true,
        mustChangePassword: true,
      },
    });

    await tx.account.create({
      data: {
        accountId: user.id,
        providerId: "credential",
        userId: user.id,
        password: passwordHash,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "PRINCIPAL_CREDENTIAL_ISSUED",
        entityType: "SiteConfig",
        entityId: user.id,
        metadata: {
          email: user.email,
          schoolName: school.name,
          eiin: normalizedEiin,
          location: parsed.data.location,
        },
      },
    });

    return { school };
  });

  revalidatePath("/admin");
  revalidatePath("/admin/schools");
  return {
    ok: true,
    schoolName: result.school.name,
    eiin: normalizedEiin,
    location: parsed.data.location,
    email: parsed.data.email,
    oneTimePassword: tempPassword,
  };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to issue Principal credential",
    };
  }
}

export async function deletePrincipalAction(userId: string) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(userId);
  if (!parsed.success) return { ok: false, error: "Invalid Principal ID" };

  const target = await prisma.user.findFirst({
    where: { id: parsed.data, role: "PRINCIPAL" },
    include: { school: { select: { name: true, eiin: true } } },
  });
  if (!target) return { ok: false, error: "Principal not found" };

  // Hard-delete from database (cascades sessions & credential accounts automatically)
  await prisma.$transaction([
    prisma.user.delete({ where: { id: target.id } }),
    prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "PRINCIPAL_DELETED",
        entityType: "SiteConfig",
        entityId: target.id,
        metadata: {
          email: target.email,
          schoolName: target.school?.name ?? null,
          eiin: target.school?.eiin ?? null,
        },
      },
    }),
  ]);

  revalidatePath("/admin");
  revalidatePath("/admin/schools");
  return { ok: true };
}

export async function deleteSchoolAction(schoolId: string) {
  const actor = await requireActionRole(["ADMIN"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = z.string().uuid().safeParse(schoolId);
  if (!parsed.success) return { ok: false, error: "Invalid school ID" };

  const school = await prisma.school.findUnique({
    where: { id: parsed.data },
    select: { id: true, name: true, eiin: true },
  });
  if (!school) return { ok: false, error: "School not found" };

  // Hard-delete dependent finance records (which use Restrict on Invoice/FeeCategory) and school users first
  await prisma.$transaction([
    prisma.payment.deleteMany({ where: { schoolId: school.id } }),
    prisma.invoice.deleteMany({ where: { schoolId: school.id } }),
    prisma.user.deleteMany({ where: { schoolId: school.id } }),
    prisma.school.delete({ where: { id: school.id } }),
    prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "SCHOOL_DELETED",
        entityType: "SiteConfig",
        entityId: school.id,
        metadata: { name: school.name, eiin: school.eiin },
      },
    }),
  ]);

  revalidatePath("/admin");
  revalidatePath("/admin/schools");
  return { ok: true };
}
