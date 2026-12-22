import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { PrintButton } from "@/components/shared/print-button";

export const dynamic = "force-dynamic";

export default async function StudentReportCardPage() {
  const actor = await requireSchoolPageRole(["STUDENT"]);
  const school = await prisma.school.findUnique({ where: { id: actor.schoolId } });
  if (!school) return null;
  const session = await getActiveSession(school.id);

  const student = await prisma.student.findFirst({
    where: { schoolId: school.id, userId: actor.userId },
    select: { id: true },
  });

  const enrollment = student
    ? await prisma.enrollment.findFirst({
        where: { schoolId: school.id, sessionId: session?.id, studentId: student.id },
        include: {
          student: true,
          schoolClass: true,
          section: true,
          marks: {
            where: { exam: { status: "PUBLISHED" } },
            include: { subject: true, exam: true },
            orderBy: { subject: { name: "asc" } },
          },
        },
      })
    : null;

  if (!enrollment) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">Report card</h1>
        <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
          No active student enrollment found yet
        </div>
      </div>
    );
  }

  const totalObtained = enrollment.marks.reduce((s, m) => s + m.obtained, 0);
  const totalMax = enrollment.marks.reduce((s, m) => s + m.maxMarks, 0);
  const avgGpa =
    enrollment.marks.length > 0
      ? (enrollment.marks.reduce((s, m) => s + m.gpa, 0) / enrollment.marks.length).toFixed(2)
      : "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Report card
        </h1>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-2xl rounded-xl border border-border bg-card p-8 print:border-0 print:p-0">
        <header className="border-b border-border pb-5 text-center">
          <h2 className="text-[20px] font-medium text-foreground">{school.name}</h2>
          <p className="mt-1 font-mono text-[12px] text-muted-foreground">
            Session {session?.name ?? "—"} · Published Academic Transcript
          </p>
        </header>

        <dl className="mt-6 grid grid-cols-2 gap-4 text-[13px] sm:grid-cols-4">
          <div>
            <dt className="text-[11px] text-muted-foreground">Student</dt>
            <dd className="mt-0.5 font-medium text-foreground">{enrollment.student.fullName}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-foreground">Code</dt>
            <dd className="mt-0.5 font-mono text-foreground">{enrollment.student.studentCode}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-foreground">Class</dt>
            <dd className="mt-0.5 text-foreground">
              {enrollment.schoolClass.name} — {enrollment.section.name}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-muted-foreground">Roll</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-foreground">
              {String(enrollment.rollNumber).padStart(2, "0")}
            </dd>
          </div>
        </dl>

        <div className="mt-6 overflow-hidden rounded-lg border border-border">
          {enrollment.marks.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-muted-foreground">
              No published results available yet
            </div>
          ) : (
            <div className="overflow-x-auto scroll-contain">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                    <th className="px-4 py-2.5 font-normal">Subject</th>
                    <th className="px-4 py-2.5 font-normal">Exam</th>
                    <th className="px-4 py-2.5 text-right font-normal">Marks</th>
                    <th className="px-4 py-2.5 text-right font-normal">Grade</th>
                    <th className="px-4 py-2.5 text-right font-normal">GPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enrollment.marks.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-2.5 font-medium text-foreground">{m.subject.name}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{m.exam.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {m.obtained}/{m.maxMarks}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">{m.grade}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {m.gpa.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-muted/30 font-medium">
                    <td colSpan={2} className="px-4 py-2.5 text-foreground">Summary</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {totalObtained}/{totalMax}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">—</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">{avgGpa}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        <footer className="mt-14 grid grid-cols-2 gap-8 pt-4 text-center text-[12px] text-muted-foreground">
          <div className="border-t border-border pt-2">Class Teacher</div>
          <div className="border-t border-border pt-2">Principal</div>
        </footer>
      </article>
    </div>
  );
}
