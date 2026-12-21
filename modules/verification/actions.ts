"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolActionRole } from "@/lib/auth/session";
import type { DocumentType } from "@/generated/prisma/enums";

function generateDocumentCode(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `DOC-${year}-${suffix}`;
}

const issueDocSchema = z.object({
  type: z.enum([
    "RECEIPT",
    "TRANSCRIPT",
    "ADMIT_CARD",
    "ID_CARD",
    "TRANSFER_CERTIFICATE",
    "TESTIMONIAL",
  ]),
  title: z.string().trim().min(3).max(120),
  referenceNumber: z.string().trim().max(60).optional().or(z.literal("")),
});

export async function issueVerificationDocumentAction(
  input: z.infer<typeof issueDocSchema>
) {
  const actor = await requireSchoolActionRole(["PRINCIPAL", "ACCOUNTANT"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const parsed = issueDocSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid document input" };
  }

  const code = generateDocumentCode();

  const doc = await prisma.verificationDocument.create({
    data: {
      schoolId: actor.schoolId,
      code,
      type: parsed.data.type as DocumentType,
      title: parsed.data.title,
      referenceNumber: parsed.data.referenceNumber || null,
    },
    select: { id: true, code: true },
  });

  await prisma.auditLog.create({
    data: {
      schoolId: actor.schoolId,
      actorId: actor.userId,
      action: "VERIFICATION_DOCUMENT_ISSUED",
      entityType: "VerificationDocument",
      entityId: doc.id,
      metadata: { code: doc.code, type: parsed.data.type, title: parsed.data.title },
    },
  });

  revalidatePath("/principal/documents");
  revalidatePath(`/verify/${doc.code}`);
  return { ok: true, id: doc.id, code: doc.code };
}

export async function revokeVerificationDocumentAction(id: string) {
  const actor = await requireSchoolActionRole(["PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  if (!z.string().uuid().safeParse(id).success) {
    return { ok: false, error: "Invalid document id" };
  }

  const existing = await prisma.verificationDocument.findFirst({
    where: { id, schoolId: actor.schoolId },
    select: { id: true, code: true },
  });
  if (!existing) return { ok: false, error: "Document not found" };

  await prisma.$transaction([
    prisma.verificationDocument.update({
      where: { id: existing.id },
      data: { isRevoked: true },
    }),
    prisma.auditLog.create({
      data: {
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: "VERIFICATION_DOCUMENT_REVOKED",
        entityType: "VerificationDocument",
        entityId: existing.id,
        metadata: { code: existing.code },
      },
    }),
  ]);

  revalidatePath("/principal/documents");
  revalidatePath(`/verify/${existing.code}`);
  return { ok: true };
}

export async function getPublicVerificationDocument(code: string) {
  const clean = code.trim().toUpperCase();
  if (!clean || clean.length < 5) return null;

  const doc = await prisma.verificationDocument.findUnique({
    where: { code: clean },
    select: {
      code: true,
      type: true,
      title: true,
      referenceNumber: true,
      issuedAt: true,
      isRevoked: true,
      school: {
        select: {
          name: true,
          slug: true,
          eiin: true,
          isVerified: true,
          isPublicListed: true,
        },
      },
    },
  });

  if (!doc) return null;

  return {
    code: doc.code,
    type: doc.type,
    title: doc.title,
    referenceNumber: doc.referenceNumber,
    issuedAt: doc.issuedAt.toISOString().slice(0, 10),
    isRevoked: doc.isRevoked,
    schoolName: doc.school.name,
    schoolSlug: doc.school.isPublicListed ? doc.school.slug : null,
    eiin: doc.school.eiin,
    schoolVerified: doc.school.isVerified,
  };
}
