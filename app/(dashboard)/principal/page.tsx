import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EnrollmentBarChart } from "@/components/charts/enrollment-bar-chart";
import { formatBdtFromPaisa } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

export default async function PrincipalDashboardPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = await prisma.school.findUnique({ where: { id: actor.schoolId } });
  if (!school) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
        School record not found.
      </div>
    );
  }
  const session = await getActiveSession(school.id);

  const [
    studentCount,
    staffCount,
    classCount,
    pendingExams,
    pendingLeaves,
    recentStudents,
    invoiceAgg,
    recentNotices,
    classCounts,
  ] = await Promise.all([
    prisma.enrollment.count({ where: { schoolId: school.id, sessionId: session?.id } }),
    prisma.staffProfile.count({ where: { schoolId: school.id } }),
    prisma.schoolClass.count({ where: { schoolId: school.id } }),
    prisma.exam.findMany({
      where: { schoolId: school.id, status: { in: ["DRAFT", "SUBMITTED"] } },
      include: { schoolClass: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.leaveRequest.count({ where: { schoolId: school.id, status: "PENDING" } }),
    prisma.enrollment.findMany({
      where: { schoolId: school.id, sessionId: session?.id },
      include: { student: true, schoolClass: true, section: true },
      orderBy: { enrolledAt: "desc" },
      take: 5,
    }),
    prisma.invoice.aggregate({
      where: { schoolId: school.id, status: { not: "VOID" } },
      _sum: { amountPaisa: true, paidPaisa: true },
    }),
    prisma.notice.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.schoolClass.findMany({
      where: { schoolId: school.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { enrollments: true } } },
    }),
  ]);

  const totalDue = (invoiceAgg._sum.amountPaisa ?? 0) - (invoiceAgg._sum.paidPaisa ?? 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          {school.name}
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          Session {session?.name ?? "—"} · Principal
        </span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Students" value={String(studentCount)} meta={`${classCount} classes`} />
        <StatCard label="Teachers & staff" value={String(staffCount)} meta={school.code} />
        <StatCard label="Pending leaves" value={String(pendingLeaves)} meta={`${pendingExams.length} exams open`} />
        <StatCard label="Fee dues" value={formatBdtFromPaisa(totalDue)} meta="Live balance" />
      </section>

      {classCounts.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-3 text-[14px] font-medium text-foreground">Enrollment by class</h2>
          <EnrollmentBarChart
            data={classCounts.map((c) => ({
              name: c.name,
              students: c._count.enrollments,
            }))}
          />
        </section>
      )}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-foreground">Recent enrollments</h2>
            <Link
              href="/principal/students"
              className="inline-flex items-center gap-1 text-[12px] text-primary hover:underline"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
          </div>
          {recentStudents.length === 0 ? (
            <div className="px-5 py-6 text-[13px] text-muted-foreground">
              No students enrolled yet
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recentStudents.map((enr) => (
                <li
                  key={enr.id}
                  className="flex items-center justify-between px-5 py-3 text-[13px]"
                >
                  <div>
                    <div className="font-medium text-foreground">{enr.student.fullName}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {enr.student.studentCode} · Roll {String(enr.rollNumber).padStart(2, "0")}
                    </div>
                  </div>
                  <span className="text-muted-foreground">
                    {enr.schoolClass.name} — {enr.section.name}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <h2 className="text-[14px] font-medium text-foreground">Exam review</h2>
              <Link
                href="/principal/exams"
                className="text-[12px] text-primary hover:underline"
              >
                Open
              </Link>
            </div>
            {pendingExams.length === 0 ? (
              <div className="px-5 py-5 text-[13px] text-muted-foreground">All caught up</div>
            ) : (
              <ul className="divide-y divide-border">
                {pendingExams.map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between px-5 py-3 text-[13px]">
                    <div>
                      <div className="font-medium text-foreground">{ex.name}</div>
                      <div className="text-[12px] text-muted-foreground">{ex.schoolClass.name}</div>
                    </div>
                    <StatusBadge label={ex.status.charAt(0) + ex.status.slice(1).toLowerCase()} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <h2 className="text-[14px] font-medium text-foreground">Notices</h2>
              <Link
                href="/principal/notices"
                className="text-[12px] text-primary hover:underline"
              >
                Publish
              </Link>
            </div>
            {recentNotices.length === 0 ? (
              <div className="px-5 py-5 text-[13px] text-muted-foreground">No notices yet</div>
            ) : (
              <ul className="divide-y divide-border">
                {recentNotices.map((n) => (
                  <li key={n.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13px]">
                    <span className="truncate text-foreground">{n.title}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {n.audience}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
