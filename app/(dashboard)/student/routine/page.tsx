import { ExternalLink } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { HomeworkSubmitList } from "@/components/student/homework-submit-list";

export const dynamic = "force-dynamic";

export default async function StudentRoutinePage() {
  const actor = await requireSchoolPageRole(["STUDENT"]);
  const school = { id: actor.schoolId };
  const session = await getActiveSession(school.id);

  const student = await prisma.student.findFirst({
    where: { schoolId: school.id, userId: actor.userId },
    select: { id: true },
  });

  const enrollment = student
    ? await prisma.enrollment.findFirst({
        where: { schoolId: school.id, sessionId: session?.id, studentId: student.id },
        include: { schoolClass: true, section: true },
      })
    : null;

  if (!student || !enrollment) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Routine &amp; homework
        </h1>
        <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
          No active enrollment found yet
        </div>
      </div>
    );
  }

  const [timetables, homeworks] = await Promise.all([
    prisma.timetableEntry.findMany({
      where: {
        schoolId: school.id,
        classId: enrollment.classId,
        sectionId: enrollment.sectionId,
      },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
      include: { subject: true },
    }),
    prisma.homework.findMany({
      where: {
        schoolId: school.id,
        classId: enrollment.classId,
        sectionId: enrollment.sectionId,
        isPublished: true,
      },
      orderBy: { dueDate: "asc" },
      include: {
        subject: true,
        submissions: {
          where: { studentId: student.id },
          take: 1,
        },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Routine &amp; homework
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          {enrollment.schoolClass.name} — {enrollment.section.name}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-foreground">Class routine</h2>
          </div>
          {timetables.length === 0 ? (
            <div className="px-5 py-6 text-[13px] text-muted-foreground">
              No routine added yet
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {timetables.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                  <div>
                    <div className="font-medium text-foreground">{t.subject.name}</div>
                    <div className="text-[12px] text-muted-foreground">{t.dayOfWeek}</div>
                    {t.attachmentUrl && (
                      <a
                        href={t.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Open file / link
                      </a>
                    )}
                  </div>
                  <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                    {t.startTime}–{t.endTime}
                    {t.room ? ` · ${t.room}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-semibold text-foreground">
              Homework &amp; submissions
            </h2>
          </div>
          <HomeworkSubmitList
            items={homeworks.map((h) => {
              const sub = h.submissions[0];
              return {
                id: h.id,
                title: h.title,
                subject: h.subject.name,
                instructions: h.instructions,
                attachmentUrl: h.attachmentUrl,
                attachmentName: h.attachmentName,
                dueDate: h.dueDate.toISOString().slice(0, 10),
                submittedAnswer: sub?.answerText ?? null,
                submittedLink: sub?.attachmentUrl ?? null,
                submittedAt: sub?.submittedAt?.toISOString().slice(0, 10) ?? null,
              };
            })}
          />
        </section>
      </div>
    </div>
  );
}
