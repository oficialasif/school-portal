"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";
import { passwordSchema } from "@/lib/validation/password";

const issueCredentialSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: passwordSchema,
  role: z.enum(["TEACHER", "ACCOUNTANT", "STUDENT", "GUARDIAN"]),
  linkedProfileId: z.string().uuid().optional().or(z.literal("")),
});

export async function issueCredentialAction(
  input: z.infer<typeof issueCredentialSchema>
) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = issueCredentialSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid credential input",
    };
  }

  const schoolId = actor.schoolId;

  // Enforce Primary Level (Classes 1–5) Portal Policy:
  // Primary students operate via Principal, Teacher, and Guardian portals only.
  if (parsed.data.role === "STUDENT" && parsed.data.linkedProfileId) {
    const activeEnrollment = await prisma.enrollment.findFirst({
      where: {
        schoolId,
        studentId: parsed.data.linkedProfileId,
        isActive: true,
      },
      orderBy: { enrolledAt: "desc" },
      select: { schoolClass: { select: { name: true, level: true } } },
    });

    if (activeEnrollment?.schoolClass.level === "PRIMARY") {
      return {
        ok: false,
        error: `Student Portal login is disabled for Primary Level (${activeEnrollment.schoolClass.name}). Please issue a Guardian account instead.`,
      };
    }
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) {
    return { ok: false, error: "Email is already registered" };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        schoolId,
        name: parsed.data.name,
        email: parsed.data.email,
        emailVerified: true,
        role: parsed.data.role,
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

    // Optional automatic profile linking by role
    if (parsed.data.linkedProfileId) {
      if (parsed.data.role === "STUDENT") {
        await tx.student.updateMany({
          where: { id: parsed.data.linkedProfileId, schoolId, userId: null },
          data: { userId: user.id },
        });
      } else if (parsed.data.role === "GUARDIAN") {
        await tx.guardian.updateMany({
          where: { id: parsed.data.linkedProfileId, schoolId, userId: null },
          data: { userId: user.id },
        });
      } else if (parsed.data.role === "TEACHER" || parsed.data.role === "ACCOUNTANT") {
        await tx.staffProfile.updateMany({
          where: { id: parsed.data.linkedProfileId, schoolId, userId: null },
          data: { userId: user.id },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "CREDENTIAL_ISSUED",
        entityType: "User",
        entityId: user.id,
        metadata: { email: user.email, role: user.role },
      },
    });
  });

  revalidatePath("/principal/credentials");
  return { ok: true };
}

export async function toggleUserActiveAction(input: {
  userId: string;
  isActive: boolean;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({ userId: z.string().uuid(), isActive: z.boolean() });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  if (parsed.data.userId === actor.userId && !parsed.data.isActive) {
    return { ok: false, error: "You cannot deactivate your own account" };
  }

  const schoolId = actor.schoolId;
  const user = await prisma.user.findFirst({
    where: { id: parsed.data.userId, schoolId },
  });
  if (!user) return { ok: false, error: "Account not found" };
  if (user.role === "ADMIN" || user.role === "PRINCIPAL") {
    return { ok: false, error: "Cannot change status of privileged accounts" };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { isActive: parsed.data.isActive },
    });
    if (!parsed.data.isActive) {
      await tx.session.deleteMany({ where: { userId: user.id } });
    }
    await tx.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: parsed.data.isActive ? "ACCOUNT_ACTIVATED" : "ACCOUNT_DEACTIVATED",
        entityType: "User",
        entityId: user.id,
      },
    });
  });

  revalidatePath("/principal/credentials");
  return { ok: true };
}

export async function resetUserPasswordAction(input: {
  userId: string;
  newPassword: string;
}) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    userId: z.string().uuid(),
    newPassword: passwordSchema,
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Weak password" };
  }

  const schoolId = actor.schoolId;
  const user = await prisma.user.findFirst({
    where: { id: parsed.data.userId, schoolId },
  });
  if (!user) return { ok: false, error: "Account not found" };
  if (user.role === "ADMIN" || user.role === "PRINCIPAL") {
    return { ok: false, error: "Cannot change status of privileged accounts" };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);

  await prisma.$transaction(async (tx) => {
    const account = await tx.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    if (account) {
      await tx.account.update({
        where: { id: account.id },
        data: { password: passwordHash },
      });
    } else {
      await tx.account.create({
        data: {
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: passwordHash,
        },
      });
    }
    await tx.user.update({
      where: { id: user.id },
      data: { mustChangePassword: true },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "PASSWORD_RESET_BY_PRINCIPAL",
        entityType: "User",
        entityId: user.id,
      },
    });
  });

  revalidatePath("/principal/credentials");
  return { ok: true };
}
