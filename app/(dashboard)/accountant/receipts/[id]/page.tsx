import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { formatBdtFromPaisa } from "@/lib/utils/money";
import { PrintButton } from "@/components/shared/print-button";

export const dynamic = "force-dynamic";

export default async function SingleReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const actor = await requireSchoolPageRole(["ACCOUNTANT"]);
  const school = await prisma.school.findUnique({ where: { id: actor.schoolId } });
  if (!school) notFound();

  const payment = await prisma.payment
    .findFirst({
      where: { id, schoolId: school.id },
      include: {
        invoice: {
          include: { student: true, category: true, session: true },
        },
      },
    })
    .catch(() => null);

  if (!payment) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/accountant/receipts"
          className="text-[13px] text-muted-foreground hover:text-foreground"
        >
          ← Back to receipts
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-lg rounded-xl border border-border bg-card p-8 print:border-0 print:p-0">
        <header className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <h1 className="text-[18px] font-medium text-foreground">{school.name}</h1>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {payment.isReversal ? "Reversal Voucher" : "Payment Receipt"}
            </p>
          </div>
          <div className="text-right font-mono text-[12px] text-foreground">
            <div>{payment.receiptNumber}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
              {payment.createdAt.toISOString().slice(0, 10)}
            </div>
          </div>
        </header>

        <dl className="mt-5 space-y-3 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Student</dt>
            <dd className="font-medium text-foreground">{payment.invoice.student.fullName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Student code</dt>
            <dd className="font-mono text-foreground">{payment.invoice.student.studentCode}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Invoice</dt>
            <dd className="font-mono text-foreground">{payment.invoice.invoiceNumber}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Category</dt>
            <dd className="text-foreground">{payment.invoice.category.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Period</dt>
            <dd className="text-foreground">{payment.invoice.periodLabel}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Method</dt>
            <dd className="font-mono text-foreground">{payment.method}</dd>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-[15px] font-medium">
            <dt className="text-foreground">Amount</dt>
            <dd className="font-mono tabular-nums text-foreground">
              {formatBdtFromPaisa(payment.amountPaisa)}
            </dd>
          </div>
        </dl>

        <footer className="mt-12 grid grid-cols-2 gap-8 text-center text-[11px] text-muted-foreground">
          <div className="border-t border-border pt-2">Guardian / Payer</div>
          <div className="border-t border-border pt-2">Accountant</div>
        </footer>
      </article>
    </div>
  );
}
