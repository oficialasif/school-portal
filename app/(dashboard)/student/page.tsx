import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const actor = await requireSchoolPageRole(["STUDENT"]);
  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);

  const [student, notices] = await Promise.all([
    prisma.student.findFirst({
      where: { schoolId, userId: actor.userId },
      include: {
        enrollments: {
          where: { sessionId: session?.id },
          orderBy: { enrolledAt: "desc" },
          take: 1,
          include: {
            schoolClass: true,
            section: true,
            attendanceRecords: { orderBy: { createdAt: "desc" }, take: 30 },
            marks: {
              where: { exam: { status: "PUBLISHED" } },
              include: { subject: true, exam: true },
            },
          },
        },
      },
    }),
    prisma.notice.findMany({
      where: {
        schoolId,
        isPublished: true,
        audience: { in: ["ALL", "STUDENTS"] },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const enrollment = student?.enrollments[0];

  if (!student || !enrollment) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">Student</h1>
        <div className="rounded-xl border border-border bg-card p-6 text-[14px] text-muted-foreground">
          No active student enrollment is linked to your account yet. Ask the Principal to link your profile.
        </div>
      </div>
    );
  }

  const totalAtt = enrollment.attendanceRecords.length;
  const presentCount = enrollment.attendanceRecords.filter(
    (r) => r.status === "PRESENT" || r.status === "LATE"
  ).length;
  const attRate = totalAtt > 0 ? `${((presentCount / totalAtt) * 100).toFixed(1)}%` : "—";
  const avgGpa =
    enrollment.marks.length > 0
      ? (
          enrollment.marks.reduce((sum, m) => sum + m.gpa, 0) / enrollment.marks.length
        ).toFixed(2)
      : "—";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          {student.fullName}
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
          {enrollment.schoolClass.name} — {enrollment.section.name} · Roll{" "}
          {String(enrollment.rollNumber).padStart(2, "0")}
        </span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Attendance" value={attRate} meta={`${presentCount}/${totalAtt} days`} />
        <StatCard label="Published GPA" value={avgGpa} meta={`${enrollment.marks.length} subjects`} />
        <StatCard label="Student code" value={student.studentCode} meta="Active" />
        <StatCard label="Notices" value={String(notices.length)} meta="Published" />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div id="results" className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-foreground">Published results</h2>
          </div>
          {enrollment.marks.length === 0 ? (
            <div className="px-5 py-6 text-[13px] text-muted-foreground">
              No published exam results yet
            </div>
          ) : (
            <div className="overflow-x-auto scroll-contain">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border text-[12px] text-muted-foreground">
                    <th className="px-5 py-2.5 font-normal">Subject</th>
                    <th className="px-5 py-2.5 text-right font-normal">Marks</th>
                    <th className="px-5 py-2.5 text-right font-normal">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enrollment.marks.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-3 font-medium text-foreground">{m.subject.name}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">
                        {m.obtained}/{m.maxMarks}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-muted-foreground">
                        {m.grade}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div id="notices" className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-foreground">Notices</h2>
          </div>
          {notices.length === 0 ? (
            <div className="px-5 py-6 text-[13px] text-muted-foreground">
              No notices published yet
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {notices.map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                  <span className="text-foreground">{n.title}</span>
                  <StatusBadge label={n.audience} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
