import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import {
  StudentPerformanceView,
  type StudentPerformanceRow,
} from "@/components/principal/student-performance-view";

export const dynamic = "force-dynamic";

export default async function PrincipalPerformancePage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);

  const enrollments = await prisma.enrollment.findMany({
    where: { schoolId, sessionId: session?.id },
    orderBy: [{ schoolClass: { sortOrder: "asc" } }, { rollNumber: "asc" }],
    include: {
      student: true,
      schoolClass: true,
      section: true,
      attendanceRecords: true,
      marks: {
        include: { subject: true, exam: true },
        orderBy: { subject: { name: "asc" } },
      },
    },
  });

  const rows: StudentPerformanceRow[] = enrollments.map((enr) => {
    const totalDays = enr.attendanceRecords.length;
    const presentDays = enr.attendanceRecords.filter((r) => r.status === "PRESENT").length;
    const lateDays = enr.attendanceRecords.filter((r) => r.status === "LATE").length;
    const absentDays = enr.attendanceRecords.filter((r) => r.status === "ABSENT").length;
    const attended = presentDays + lateDays;
    const attendanceRate =
      totalDays > 0 ? `${((attended / totalDays) * 100).toFixed(1)}%` : "—";

    const avgGpa =
      enr.marks.length > 0
        ? (enr.marks.reduce((sum, m) => sum + m.gpa, 0) / enr.marks.length).toFixed(2)
        : "—";

    return {
      id: enr.student.id,
      studentCode: enr.student.studentCode,
      fullName: enr.student.fullName,
      classLabel: `${enr.schoolClass.name} — ${enr.section.name}`,
      rollNumber: enr.rollNumber,
      totalDays,
      presentDays,
      absentDays,
      lateDays,
      attendanceRate,
      avgGpa,
      marks: enr.marks.map((m) => ({
        id: m.id,
        examName: m.exam.name,
        examStatus: m.exam.status,
        subjectName: m.subject.name,
        obtained: m.obtained,
        maxMarks: m.maxMarks,
        grade: m.grade,
        gpa: m.gpa,
      })),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">
            Student performance
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Read-only lookup for any student&apos;s attendance, exam results, and GPA.
          </p>
        </div>
        <span className="font-mono text-[12px] text-muted-foreground">
          Session {session?.name ?? "—"} · Read-only
        </span>
      </div>

      <StudentPerformanceView students={rows} />
    </div>
  );
}
