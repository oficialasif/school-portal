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

  const [staff, timetables, assignments] = await Promise.all([
    prisma.staffProfile.findMany({
      where: { schoolId, isActive: true },
      orderBy: { fullName: "asc" },
    }),
    prisma.timetableEntry.findMany({
      where: { schoolId, sessionId: session?.id },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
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
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">
            Teacher schedules
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Read-only view of weekly class periods and teacher assignments.
          </p>
        </div>
        <span className="font-mono text-[12px] text-muted-foreground">
          Session {session?.name ?? "—"}
        </span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Active staff" value={String(staff.length)} meta="Teachers & staff" />
        <StatCard label="Periods" value={String(timetables.length)} meta="Weekly routine slots" />
        <StatCard label="Assignments" value={String(assignments.length)} meta="Subject mappings" />
      </section>

      <TeacherSchedulesView
        teachers={staff.map((t) => ({
          id: t.id,
          name: t.fullName,
          designation: t.designation,
        }))}
        schedules={timetables.map((t) => ({
          id: t.id,
          teacherId: t.staffId,
          teacherName: t.staff?.fullName ?? "Unassigned",
          dayOfWeek: t.dayOfWeek,
          timeRange: `${t.startTime}–${t.endTime}`,
          subjectName: t.subject.name,
          classLabel: `${t.schoolClass.name} — ${t.section.name}`,
          room: t.room,
        }))}
      />

      {assignments.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-foreground">
              Assigned classes &amp; subjects
            </h2>
          </div>
          <ul className="divide-y divide-border">
            {assignments.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[13px]"
              >
                <span className="font-medium text-foreground">{a.staff.fullName}</span>
                <span className="text-muted-foreground">
                  {a.schoolClass.name} — {a.section.name} · {a.subject?.name ?? "All subjects"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
