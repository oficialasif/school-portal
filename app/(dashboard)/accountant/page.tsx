import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StatCard } from "@/components/shared/stat-card";
import { AccountantWorkspace } from "@/components/accountant/accountant-workspace";
import { FinanceBarChart } from "@/components/charts/finance-bar-chart";
import { formatBdtFromPaisa } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

export default async function AccountantDashboardPage() {
  const actor = await requireSchoolPageRole(["ACCOUNTANT"]);
  const school = await prisma.school.findUnique({ where: { id: actor.schoolId } });
  const schoolId = actor.schoolId;

  const [students, categories, invoices, payments] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId, status: "ACTIVE" },
      orderBy: { fullName: "asc" },
    }),
    prisma.feeCategory.findMany({
      where: { schoolId },
      orderBy: { name: "asc" },
    }),
    prisma.invoice.findMany({
      where: { schoolId },
      orderBy: { createdAt: "desc" },
      include: { student: true },
    }),
    // Include reversals (stored with negative amountPaisa) so net collections are accurate
    prisma.payment.findMany({
      where: { schoolId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const activeInvoices = invoices.filter((i) => i.status !== "VOID");
  const totalCollected = payments.reduce((sum, p) => sum + p.amountPaisa, 0);
  const totalInvoiced = activeInvoices.reduce((sum, i) => sum + i.amountPaisa, 0);
  const totalDue = totalInvoiced - activeInvoices.reduce((sum, i) => sum + i.paidPaisa, 0);
  const netReceiptCount = payments.filter((p) => !p.isReversal).length;

  const byMethod = {
    CASH: payments.filter((p) => p.method === "CASH").reduce((s, p) => s + p.amountPaisa, 0),
    BANK: payments.filter((p) => p.method === "BANK").reduce((s, p) => s + p.amountPaisa, 0),
    MFS: payments.filter((p) => p.method === "MFS").reduce((s, p) => s + p.amountPaisa, 0),
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Finance
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          {school?.currency ?? "BDT"} · Accountant
        </span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Net collected"
          value={formatBdtFromPaisa(totalCollected)}
          meta={`${netReceiptCount} receipts`}
        />
        <StatCard
          label="Active invoiced"
          value={formatBdtFromPaisa(totalInvoiced)}
          meta={`${activeInvoices.length} active invoices`}
        />
        <StatCard
          label="Outstanding"
          value={formatBdtFromPaisa(totalDue)}
          meta="Excludes voided"
        />
        <StatCard label="Categories" value={String(categories.length)} meta="Active rules" />
      </section>

      <AccountantWorkspace
        students={students.map((s) => ({
          id: s.id,
          label: `${s.fullName} (${s.studentCode})`,
        }))}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          amountPaisa: c.amountPaisa,
        }))}
        invoices={invoices.map((i) => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          studentName: i.student.fullName,
          studentCode: i.student.studentCode,
          periodLabel: i.periodLabel,
          amountPaisa: i.amountPaisa,
          paidPaisa: i.paidPaisa,
          status: i.status,
        }))}
      />

      <section id="reconciliation" className="rounded-xl border border-border bg-card p-5 space-y-5">
        <h2 className="text-[14px] font-medium text-foreground">Reconciliation (net of reversals)</h2>
        <FinanceBarChart
          data={[
            { name: "Cash", amount: Math.round(byMethod.CASH / 100) },
            { name: "Bank", amount: Math.round(byMethod.BANK / 100) },
            { name: "MFS", amount: Math.round(byMethod.MFS / 100) },
          ]}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-muted/60 px-4 py-3">
            <div className="text-[12px] text-muted-foreground">Cash</div>
            <div className="mt-1 font-mono text-[18px] font-medium tabular-nums">
              {formatBdtFromPaisa(byMethod.CASH)}
            </div>
          </div>
          <div className="rounded-lg bg-muted/60 px-4 py-3">
            <div className="text-[12px] text-muted-foreground">Bank</div>
            <div className="mt-1 font-mono text-[18px] font-medium tabular-nums">
              {formatBdtFromPaisa(byMethod.BANK)}
            </div>
          </div>
          <div className="rounded-lg bg-muted/60 px-4 py-3">
            <div className="text-[12px] text-muted-foreground">MFS</div>
            <div className="mt-1 font-mono text-[18px] font-medium tabular-nums">
              {formatBdtFromPaisa(byMethod.MFS)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
