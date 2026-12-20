import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { ExamsManager } from "@/components/principal/exams-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalExamsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = { id: actor.schoolId };
  const [classes, exams] = await Promise.all([
    prisma.schoolClass.findMany({
      where: { schoolId: school.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
    prisma.exam.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
      include: { schoolClass: true, _count: { select: { marks: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-[26px] font-medium tracking-tight text-foreground">
        Examinations
      </h1>
      <ExamsManager
        classes={classes.map((c) => ({ id: c.id, name: c.name }))}
        exams={exams.map((ex) => ({
          id: ex.id,
          name: ex.name,
          className: ex.schoolClass.name,
          status: ex.status,
          marksCount: ex._count.marks,
        }))}
      />
    </div>
  );
}
