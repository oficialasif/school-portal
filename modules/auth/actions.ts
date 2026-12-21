"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { passwordSchema } from "@/lib/validation/password";

const changePasswordSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function completeFirstLoginPasswordChangeAction(input: {
  newPassword: string;
  confirmPassword: string;
}) {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password",
    };
  }

  const lowerPwd = parsed.data.newPassword.toLowerCase();
  const emailLocal = actor.email.split("@")[0]?.toLowerCase() ?? "";
  if (emailLocal.length >= 3 && lowerPwd.includes(emailLocal)) {
    return {
      ok: false,
      error: "Password must not contain your email",
    };
  }

  const account = await prisma.account.findFirst({
    where: { userId: actor.userId, providerId: "credential" },
  });
  if (!account?.password) {
    return { ok: false, error: "Credential account not found" };
  }

  const isSameAsOld = await verifyPassword({
    hash: account.password,
    password: parsed.data.newPassword,
  });
  if (isSameAsOld) {
    return {
      ok: false,
      error: "Choose a new password different from the one-time password",
    };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const currentSession = await auth.api.getSession({ headers: await headers() });
  const currentSessionToken = currentSession?.session?.token;

  await prisma.$transaction([
    prisma.account.update({
      where: { id: account.id },
      data: { password: passwordHash },
    }),
    prisma.user.update({
      where: { id: actor.userId },
      data: { mustChangePassword: false },
    }),
    prisma.session.deleteMany({
      where: {
        userId: actor.userId,
        ...(currentSessionToken ? { token: { not: currentSessionToken } } : {}),
      },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "PASSWORD_CHANGED_FIRST_LOGIN",
        entityType: "User",
        entityId: actor.userId,
      },
    }),
  ]);

  revalidatePath("/", "layout");
  revalidatePath("/portal");
  return { ok: true };
}

const selfResetPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function changeOwnPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = selfResetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password input",
    };
  }

  const account = await prisma.account.findFirst({
    where: { userId: actor.userId, providerId: "credential" },
  });
  if (!account?.password) {
    return { ok: false, error: "Credential account not found" };
  }

  const validCurrent = await verifyPassword({
    hash: account.password,
    password: parsed.data.currentPassword,
  });
  if (!validCurrent) {
    return { ok: false, error: "Current password is incorrect" };
  }

  const isSameAsOld = await verifyPassword({
    hash: account.password,
    password: parsed.data.newPassword,
  });
  if (isSameAsOld) {
    return {
      ok: false,
      error: "New password must be different from your current password",
    };
  }

  const lowerPwd = parsed.data.newPassword.toLowerCase();
  const emailLocal = actor.email.split("@")[0]?.toLowerCase() ?? "";
  if (emailLocal.length >= 3 && lowerPwd.includes(emailLocal)) {
    return {
      ok: false,
      error: "Password must not contain your email",
    };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const currentSession = await auth.api.getSession({ headers: await headers() });
  const currentSessionToken = currentSession?.session?.token;

  await prisma.$transaction([
    prisma.account.update({
      where: { id: account.id },
      data: { password: passwordHash },
    }),
    prisma.user.update({
      where: { id: actor.userId },
      data: { mustChangePassword: false },
    }),
    prisma.session.deleteMany({
      where: {
        userId: actor.userId,
        ...(currentSessionToken ? { token: { not: currentSessionToken } } : {}),
      },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "PASSWORD_CHANGED_SELF",
        entityType: "User",
        entityId: actor.userId,
      },
    }),
  ]);

  revalidatePath("/principal/security");
  return { ok: true };
}
