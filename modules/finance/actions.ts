"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolActionRole } from "@/lib/auth/session";
import { bdtToPaisa } from "@/lib/utils/money";

function generateDocNumber(prefix: string): string {
  const stamp = new Date().toISOString().slice(2, 10).replaceAll("-", "");
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

export async function createFeeCategoryAction(input: {
  name: string;
  amountBdt: number;
}) {
  const actor = await requireSchoolActionRole(["ACCOUNTANT", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    name: z.string().trim().min(2).max(60),
    amountBdt: z.number().positive().max(1_000_000),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid fee category" };
  }

  const schoolId = actor.schoolId;
  try {
    const category = await prisma.feeCategory.create({
      data: {
        schoolId,
        name: parsed.data.name,
        amountPaisa: bdtToPaisa(parsed.data.amountBdt),
      },
    });
    await prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "FEE_CATEGORY_CREATED",
        entityType: "FeeCategory",
        entityId: category.id,
        metadata: { name: category.name, amountPaisa: category.amountPaisa },
      },
    });
    revalidatePath("/accountant");
    return { ok: true };
  } catch {
    return { ok: false, error: "Fee category already exists" };
  }
}

export async function createInvoiceAction(input: {
  studentId: string;
  categoryId: string;
  periodLabel: string;
  amountBdt?: number;
}) {
  const actor = await requireSchoolActionRole(["ACCOUNTANT", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    studentId: z.string().uuid(),
    categoryId: z.string().uuid(),
    periodLabel: z.string().trim().min(2).max(40),
    amountBdt: z.number().positive().max(1_000_000).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid invoice" };
  }

  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);
  if (!session) return { ok: false, error: "No active academic session" };

  const [student, category] = await Promise.all([
    prisma.student.findFirst({ where: { id: parsed.data.studentId, schoolId } }),
    prisma.feeCategory.findFirst({ where: { id: parsed.data.categoryId, schoolId } }),
  ]);
  if (!student || !category) return { ok: false, error: "Student or fee category not found" };

  const amountPaisa =
    parsed.data.amountBdt !== undefined
      ? bdtToPaisa(parsed.data.amountBdt)
      : category.amountPaisa;

  const invoiceNumber = generateDocNumber(`INV-${session.name}`);

  await prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        schoolId,
        sessionId: session.id,
        studentId: student.id,
        categoryId: category.id,
        invoiceNumber,
        periodLabel: parsed.data.periodLabel,
        amountPaisa,
        paidPaisa: 0,
        status: "DUE",
      },
    });
    await tx.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "INVOICE_CREATED",
        entityType: "Invoice",
        entityId: invoice.id,
        metadata: { invoiceNumber, amountPaisa, periodLabel: parsed.data.periodLabel },
      },
    });
  });

  revalidatePath("/accountant");
  revalidatePath("/guardian");
  revalidatePath("/principal");
  return { ok: true, invoiceNumber };
}

export async function recordPaymentAction(input: {
  invoiceId: string;
  amountBdt: number;
  method: "CASH" | "BANK" | "MFS";
  reference?: string;
}) {
  const actor = await requireSchoolActionRole(["ACCOUNTANT", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    invoiceId: z.string().uuid(),
    amountBdt: z.number().positive().max(1_000_000),
    method: z.enum(["CASH", "BANK", "MFS"]),
    reference: z.string().trim().max(80).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid payment" };
  }

  const schoolId = actor.schoolId;
  const amountPaisa = bdtToPaisa(parsed.data.amountBdt);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: parsed.data.invoiceId, schoolId },
      });
      if (!invoice) throw new Error("Invoice not found");
      if (invoice.status === "VOID") {
        throw new Error("Cannot record payment on a voided invoice");
      }
      if (invoice.status === "PAID") {
        throw new Error("Invoice is already fully paid");
      }

      const remaining = invoice.amountPaisa - invoice.paidPaisa;
      if (amountPaisa > remaining) {
        throw new Error("Payment exceeds remaining balance");
      }

      const receiptNumber = generateDocNumber("RCP");

      const payment = await tx.payment.create({
        data: {
          schoolId,
          invoiceId: invoice.id,
          receiptNumber,
          amountPaisa,
          method: parsed.data.method,
          reference: parsed.data.reference || null,
        },
      });

      const newPaid = invoice.paidPaisa + amountPaisa;
      const newStatus = newPaid >= invoice.amountPaisa ? "PAID" : "PARTIAL";

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { paidPaisa: newPaid, status: newStatus },
      });

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId: actor.userId,
          action: "PAYMENT_RECORDED",
          entityType: "Payment",
          entityId: payment.id,
          metadata: { receiptNumber, amountPaisa, method: parsed.data.method },
        },
      });

      return receiptNumber;
    });

    revalidatePath("/accountant");
    revalidatePath("/accountant/receipts");
    revalidatePath("/guardian");
    revalidatePath("/principal");
    return { ok: true, receiptNumber: result };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Payment failed",
    };
  }
}

export async function reversePaymentAction(input: {
  paymentId: string;
  reason?: string;
}) {
  const actor = await requireSchoolActionRole(["ACCOUNTANT", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    paymentId: z.string().uuid(),
    reason: z.string().trim().max(200).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid reversal request" };

  const schoolId = actor.schoolId;

  try {
    await prisma.$transaction(async (tx) => {
      const original = await tx.payment.findFirst({
        where: { id: parsed.data.paymentId, schoolId, isReversal: false },
        include: { invoice: true },
      });
      if (!original) throw new Error("Original payment not found");

      // Prevent double reversal of the same payment
      const existingReversal = await tx.payment.findFirst({
        where: {
          schoolId,
          invoiceId: original.invoiceId,
          isReversal: true,
          reference: original.receiptNumber,
        },
      });
      if (existingReversal) {
        throw new Error("This payment has already been reversed");
      }

      const newPaid = original.invoice.paidPaisa - original.amountPaisa;
      if (newPaid < 0) {
        throw new Error("Reversal would make invoice balance negative");
      }

      const receiptNumber = generateDocNumber("REV");

      await tx.payment.create({
        data: {
          schoolId,
          invoiceId: original.invoiceId,
          receiptNumber,
          amountPaisa: -original.amountPaisa,
          method: original.method,
          reference: original.receiptNumber,
          isReversal: true,
          note: parsed.data.reason || "Reversal entry",
        },
      });

      const newStatus =
        newPaid === 0
          ? "DUE"
          : newPaid >= original.invoice.amountPaisa
          ? "PAID"
          : "PARTIAL";

      await tx.invoice.update({
        where: { id: original.invoiceId },
        data: { paidPaisa: newPaid, status: newStatus },
      });

      await tx.auditLog.create({
        data: {
          schoolId,
          actorId: actor.userId,
          action: "PAYMENT_REVERSED",
          entityType: "Payment",
          entityId: original.id,
          reason: parsed.data.reason || "Manual reversal",
          metadata: { originalReceipt: original.receiptNumber, receiptNumber },
        },
      });
    });

    revalidatePath("/accountant");
    revalidatePath("/accountant/receipts");
    revalidatePath("/guardian");
    revalidatePath("/principal");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Reversal failed",
    };
  }
}

export async function voidInvoiceAction(input: {
  invoiceId: string;
  reason?: string;
}) {
  const actor = await requireSchoolActionRole(["ACCOUNTANT", "PRINCIPAL"]);
  if (!actor) return { ok: false, error: "Unauthorized" };

  const schema = z.object({
    invoiceId: z.string().uuid(),
    reason: z.string().trim().max(200).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid invoice" };

  const schoolId = actor.schoolId;
  const inv = await prisma.invoice.findFirst({
    where: { id: parsed.data.invoiceId, schoolId },
  });
  if (!inv) return { ok: false, error: "Invoice not found" };
  if (inv.status === "VOID") {
    return { ok: false, error: "Invoice is already voided" };
  }
  if (inv.paidPaisa > 0) {
    return { ok: false, error: "Reverse payments before voiding this invoice" };
  }

  await prisma.$transaction([
    prisma.invoice.update({
      where: { id: inv.id },
      data: { status: "VOID" },
    }),
    prisma.auditLog.create({
      data: {
        schoolId,
        actorId: actor.userId,
        action: "INVOICE_VOIDED",
        entityType: "Invoice",
        entityId: inv.id,
        reason: parsed.data.reason || "Voided by accountant",
      },
    }),
  ]);

  revalidatePath("/accountant");
  revalidatePath("/guardian");
  revalidatePath("/principal");
  return { ok: true };
}
