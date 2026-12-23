import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StatCard } from "@/components/shared/stat-card";
import { TeacherSchedulesView } from "@/components/principal/teacher-schedules-view";

export const dynamic = "force-dynamic";

export default async function PrincipalSchedulesPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const schoolId = actor.schoolId;
  const session = await getActiveSession(schoolId);

  const [staff, classes, timetables, assignments] = await Promise.all([
    prisma.staffProfile.findMany({
      where: { schoolId, isActive: true },
      orderBy: { fullName: "asc" },
    }),
    prisma.schoolClass.findMany({
      where: { schoolId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        sections: { where: { isActive: true }, orderBy: { name: "asc" } },
        subjects: { where: { isActive: true }, orderBy: { code: "asc" } },
      },
    }),
    prisma.timetableEntry.findMany({
      where: { schoolId, sessionId: session?.id },
      orderBy: [{ startTime: "asc" }],
      include: {
        staff: true,
        schoolClass: true,
        section: true,
        subject: true,
      },
    }),
    prisma.teacherAssignment.findMany({
      where: { schoolId, sessionId: session?.id },
      include: { staff: true, schoolClass: true, section: true, subject: true },
      orderBy: [
        { schoolClass: { sortOrder: "asc" } },
        { section: { name: "asc" } },
        { isClassTeacher: "desc" },
      ],
    }),
  ]);

  const scheduledTeacherIds = new Set(
    timetables.map((t) => t.staffId).filter((id): id is string => Boolean(id))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">
            Routines &amp; teacher schedules
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Auto-generate conflict-free routines for Primary, Secondary &amp; College (3–4 classes/day per teacher), or add/edit any period manually.
          </p>
        </div>
        <span className="rounded-full border border-border bg-card px-3 py-1 font-mono text-[12px] text-muted-foreground">
          Session {session?.name ?? "—"}
        </span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active staff" value={String(staff.length)} meta="Teachers & staff" />
        <StatCard
          label="Scheduled teachers"
          value={String(scheduledTeacherIds.size)}
          meta="With routine slots"
        />
        <StatCard label="Weekly periods" value={String(timetables.length)} meta="Total class slots" />
        <StatCard label="Assignments" value={String(assignments.length)} meta="Subject mappings" />
      </section>

      <TeacherSchedulesView
        teachers={staff.map((t) => ({
          id: t.id,
          name: t.fullName,
          designation: t.designation,
        }))}
        classes={classes.map((c) => ({
          id: c.id,
          name: c.name,
          level: c.level,
          sections: c.sections.map((s) => ({ id: s.id, name: s.name })),
          subjects: c.subjects.map((sub) => ({
            id: sub.id,
            code: sub.code,
            name: sub.name,
          })),
        }))}
        schedules={timetables.map((t) => ({
          id: t.id,
          teacherId: t.staffId,
          teacherName: t.staff?.fullName ?? "Unassigned",
          dayOfWeek: t.dayOfWeek,
          startTime: t.startTime,
          endTime: t.endTime,
          timeRange: `${t.startTime}–${t.endTime}`,
          subjectId: t.subjectId,
          subjectCode: t.subject.code,
          subjectName: t.subject.name,
          classId: t.classId,
          classLevel: t.schoolClass.level,
          sectionId: t.sectionId,
          classLabel: `${t.schoolClass.name} — ${t.section.name}`,
          room: t.room,
        }))}
        assignments={assignments.map((a) => ({
          id: a.id,
          staffId: a.staffId,
          staffName: a.staff.fullName,
          classId: a.classId,
          className: a.schoolClass.name,
          sectionName: a.section.name,
          subjectCode: a.subject?.code ?? null,
          subjectName: a.subject?.name ?? "All subjects",
          isClassTeacher: a.isClassTeacher,
        }))}
      />
    </div>
  );
}
