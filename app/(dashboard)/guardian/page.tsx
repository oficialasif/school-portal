import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import {
  GuardianWorkspace,
  type GuardianChildView,
} from "@/components/guardian/guardian-workspace";

export const dynamic = "force-dynamic";

export default async function GuardianDashboardPage() {
  const actor = await requireSchoolPageRole(["GUARDIAN"]);
  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);

  const [guardian, notices] = await Promise.all([
    prisma.guardian.findFirst({
      where: { schoolId, userId: actor.userId },
      include: {
        studentLinks: {
          where: { isVerified: true },
          include: {
            student: {
              include: {
                enrollments: {
                  where: { sessionId: session?.id },
                  include: {
                    schoolClass: true,
                    section: true,
                    attendanceRecords: true,
                    marks: {
                      where: { exam: { status: "PUBLISHED" } },
                      include: { subject: true },
                    },
                  },
                },
                invoices: { orderBy: { createdAt: "desc" } },
              },
            },
          },
        },
      },
    }),
    prisma.notice.findMany({
      where: {
        schoolId,
        isPublished: true,
        audience: { in: ["ALL", "GUARDIANS"] },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const childrenList: GuardianChildView[] =
    guardian?.studentLinks.map((link) => {
      const stu = link.student;
      const enr = stu.enrollments[0];
      const totalAtt = enr?.attendanceRecords.length ?? 0;
      const presentCount =
        enr?.attendanceRecords.filter((r) => r.status === "PRESENT" || r.status === "LATE")
          .length ?? 0;
      // Exclude VOID invoices from due balance
      const duePaisa = stu.invoices
        .filter((inv) => inv.status !== "VOID")
        .reduce((sum, inv) => sum + (inv.amountPaisa - inv.paidPaisa), 0);
      const marks = enr?.marks ?? [];
      const avgGpa =
        marks.length > 0
          ? (marks.reduce((sum, m) => sum + m.gpa, 0) / marks.length).toFixed(2)
          : "—";

      return {
        id: stu.id,
        name: stu.fullName,
        code: stu.studentCode,
        className: enr ? `${enr.schoolClass.name} — ${enr.section.name}` : "—",
        roll: enr?.rollNumber ?? 0,
        attendanceRate: totalAtt > 0 ? `${((presentCount / totalAtt) * 100).toFixed(1)}%` : "—",
        duePaisa,
        latestGpa: avgGpa,
        results: marks.map((m) => ({
          id: m.id,
          subject: m.subject.name,
          obtained: m.obtained,
          maxMarks: m.maxMarks,
          grade: m.grade,
        })),
        invoices: stu.invoices.map((inv) => ({
          id: inv.id,
          no: inv.invoiceNumber,
          period: inv.periodLabel,
          amountPaisa: inv.amountPaisa,
          status: inv.status,
        })),
      };
    }) ?? [];

  return (
    <GuardianWorkspace
      childrenList={childrenList}
      notices={notices.map((n) => ({
        id: n.id,
        title: n.title,
        date: n.createdAt.toISOString().slice(0, 10),
      }))}
    />
  );
}
