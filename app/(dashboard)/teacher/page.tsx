import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { getSchoolTodayDate } from "@/lib/utils/date";
import { TeacherWorkspace } from "@/components/teacher/teacher-workspace";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const actor = await requireSchoolPageRole(["TEACHER"]);
  const schoolId = actor.schoolId;
  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  const session = await getActiveSession(schoolId);

  const sections = await prisma.section.findMany({
    where: { schoolId },
    orderBy: [{ schoolClass: { sortOrder: "asc" } }, { name: "asc" }],
    include: {
      schoolClass: {
        include: {
          subjects: { orderBy: { name: "asc" } },
          exams: { where: { sessionId: session?.id }, orderBy: { createdAt: "desc" } },
        },
      },
      enrollments: {
        where: { sessionId: session?.id },
        orderBy: { rollNumber: "asc" },
        include: { student: true },
      },
    },
  });

  const todayDate = getSchoolTodayDate(school?.timezone ?? "Asia/Dhaka");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Attendance & marks
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          Session {session?.name ?? "—"} · {actor.role}
        </span>
      </div>

      <TeacherWorkspace
        todayDate={todayDate}
        sections={sections.map((s) => ({
          id: s.id,
          classId: s.classId,
          label: `${s.schoolClass.name} — ${s.name}`,
          enrollments: s.enrollments.map((enr) => ({
            id: enr.id,
            rollNumber: enr.rollNumber,
            studentName: enr.student.fullName,
            studentCode: enr.student.studentCode,
          })),
          subjects: s.schoolClass.subjects.map((sub) => ({
            id: sub.id,
            name: sub.name,
            maxMarks: sub.maxMarks,
          })),
          exams: s.schoolClass.exams.map((ex) => ({
            id: ex.id,
            name: ex.name,
            status: ex.status,
          })),
        }))}
      />
    </div>
  );
}
