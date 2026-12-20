import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { getSchoolTodayDate } from "@/lib/utils/date";
import { HomeworkRoutineWorkspace } from "@/components/teacher/homework-routine-workspace";

export const dynamic = "force-dynamic";

export default async function TeacherHomeworkPage() {
  const actor = await requireSchoolPageRole(["TEACHER"]);
  const school = { id: actor.schoolId };

  const [sections, homeworks, timetables] = await Promise.all([
    prisma.section.findMany({
      where: { schoolId: school.id },
      orderBy: [{ schoolClass: { sortOrder: "asc" } }, { name: "asc" }],
      include: { schoolClass: { include: { subjects: { orderBy: { name: "asc" } } } } },
    }),
    prisma.homework.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { subject: true, schoolClass: true, section: true },
    }),
    prisma.timetableEntry.findMany({
      where: { schoolId: school.id },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      take: 30,
      include: { subject: true, schoolClass: true, section: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Homework & routine
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">Teacher</span>
      </div>

      <HomeworkRoutineWorkspace
        defaultDate={getSchoolTodayDate()}
        sections={sections.map((s) => ({
          id: s.id,
          classId: s.classId,
          label: `${s.schoolClass.name} — ${s.name}`,
          subjects: s.schoolClass.subjects.map((sub) => ({ id: sub.id, name: sub.name })),
        }))}
        homeworks={homeworks.map((h) => ({
          id: h.id,
          title: h.title,
          subject: h.subject.name,
          section: `${h.schoolClass.name} — ${h.section.name}`,
          dueDate: h.dueDate.toISOString().slice(0, 10),
        }))}
        timetables={timetables.map((t) => ({
          id: t.id,
          dayOfWeek: t.dayOfWeek,
          timeRange: `${t.startTime}–${t.endTime}`,
          subject: t.subject.name,
          section: `${t.schoolClass.name} — ${t.section.name}`,
          room: t.room,
        }))}
      />
    </div>
  );
}
