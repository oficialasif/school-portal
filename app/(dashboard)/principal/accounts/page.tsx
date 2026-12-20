import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StatCard } from "@/components/shared/stat-card";
import { formatBdtFromPaisa } from "@/lib/utils/money";
import {
  StudentAccountsView,
  type StudentAccountRow,
} from "@/components/principal/student-accounts-view";

export const dynamic = "force-dynamic";

export default async function PrincipalAccountsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);

  const [students, payments] = await Promise.all([
    prisma.student.findMany({
      where: { schoolId },
      orderBy: { fullName: "asc" },
      include: {
        enrollments: {
          where: { sessionId: session?.id },
          include: { schoolClass: true, section: true },
          take: 1,
        },
        invoices: {
          where: { status: { not: "VOID" } },
          select: { amountPaisa: true, paidPaisa: true, status: true },
        },
      },
    }),
    prisma.payment.findMany({
      where: { schoolId },
      select: { amountPaisa: true, method: true },
    }),
  ]);

  const rows: StudentAccountRow[] = students.map((s) => {
    const enr = s.enrollments[0];
    const totalBilledPaisa = s.invoices.reduce((sum, inv) => sum + inv.amountPaisa, 0);
    const totalPaidPaisa = s.invoices.reduce((sum, inv) => sum + inv.paidPaisa, 0);
    const duePaisa = Math.max(0, totalBilledPaisa - totalPaidPaisa);
    const statusLabel =
      s.invoices.length === 0
        ? "No invoice"
        : duePaisa === 0
        ? "Paid"
        : totalPaidPaisa > 0
        ? "Partial"
        : "Due";

    return {
      id: s.id,
      studentCode: s.studentCode,
      fullName: s.fullName,
      classLabel: enr ? `${enr.schoolClass.name} — ${enr.section.name}` : "—",
      totalBilledPaisa,
      totalPaidPaisa,
      duePaisa,
      invoiceCount: s.invoices.length,
      statusLabel,
    };
  });

  const totalCollected = payments.reduce((sum, p) => sum + p.amountPaisa, 0);
  const totalBilled = rows.reduce((sum, r) => sum + r.totalBilledPaisa, 0);
  const totalDue = rows.reduce((sum, r) => sum + r.duePaisa, 0);
  const studentsWithDues = rows.filter((r) => r.duePaisa > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">
            Accounts overview
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Read-only view of student billing, payments, and dues. Managed by Accountant.
          </p>
        </div>
        <span className="font-mono text-[12px] text-muted-foreground">Read-only</span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Net collected" value={formatBdtFromPaisa(totalCollected)} meta="Net of reversals" />
        <StatCard label="Total billed" value={formatBdtFromPaisa(totalBilled)} meta="Excludes voided" />
        <StatCard label="Total dues" value={formatBdtFromPaisa(totalDue)} meta={`${studentsWithDues} students due`} />
        <StatCard label="Students" value={String(rows.length)} meta="Active records" />
      </section>

      <StudentAccountsView rows={rows} />
    </div>
  );
}
