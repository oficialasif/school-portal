import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { formatBdtFromPaisa } from "@/lib/utils/money";
import { PrintButton } from "@/components/shared/print-button";
import { ReverseReceiptButton } from "@/components/accountant/reverse-receipt-button";

export const dynamic = "force-dynamic";

export default async function AccountantReceiptsPage() {
  const actor = await requireSchoolPageRole(["ACCOUNTANT"]);
  const payments = await prisma.payment.findMany({
    where: { schoolId: actor.schoolId },
    orderBy: { createdAt: "desc" },
    include: { invoice: { include: { student: true, category: true } } },
  });

  const reversedRefs = new Set(
    payments.filter((p) => p.isReversal && p.reference).map((p) => p.reference as string)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Receipts
        </h1>
        <PrintButton />
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        {payments.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">
            No payment receipts issued yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[12px] text-muted-foreground">
                  <th className="px-5 py-2.5 font-normal">Receipt</th>
                  <th className="px-5 py-2.5 font-normal">Student</th>
                  <th className="px-5 py-2.5 font-normal">Category</th>
                  <th className="px-5 py-2.5 font-normal">Method</th>
                  <th className="px-5 py-2.5 text-right font-normal">Amount</th>
                  <th className="px-5 py-2.5 text-right font-normal">Date</th>
                  <th className="px-5 py-2.5 text-right font-normal print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id} className={p.isReversal ? "bg-muted/40" : undefined}>
                    <td className="px-5 py-3 font-mono text-[12px] font-medium text-primary">
                      <Link href={`/accountant/receipts/${p.id}`} className="hover:underline">
                        {p.receiptNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-foreground">{p.invoice.student.fullName}</td>
                    <td className="px-5 py-3 text-muted-foreground">{p.invoice.category.name}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">{p.method}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-foreground">
                      {formatBdtFromPaisa(p.amountPaisa)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[12px] text-muted-foreground tabular-nums">
                      {p.createdAt.toISOString().slice(0, 10)}
                    </td>
                    <td className="px-5 py-3 text-right print:hidden">
                      {p.isReversal ? (
                        <span className="font-mono text-[11px] text-muted-foreground">Reversal</span>
                      ) : reversedRefs.has(p.receiptNumber) ? (
                        <span className="font-mono text-[11px] text-muted-foreground">Reversed</span>
                      ) : (
                        <ReverseReceiptButton paymentId={p.id} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
