import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { AcademicsManager } from "@/components/principal/academics-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalAcademicsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = await prisma.school.findUnique({ where: { id: actor.schoolId } });
  if (!school) return null;

  const [sessions, classes] = await Promise.all([
    prisma.academicSession.findMany({
      where: { schoolId: school.id },
      orderBy: { startDate: "desc" },
    }),
    prisma.schoolClass.findMany({
      where: { schoolId: school.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        sections: { orderBy: { name: "asc" } },
        subjects: { orderBy: { code: "asc" } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-medium tracking-tight text-foreground">Academics</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Manage academic sessions, select Class 1–12 presets with Section A &amp; B, and publish subjects with class-based codes.
          </p>
        </div>
        <span className="font-mono text-[12px] text-muted-foreground">{school.name}</span>
      </div>

      <AcademicsManager
        sessions={sessions.map((s) => ({
          id: s.id,
          name: s.name,
          startDate: s.startDate.toISOString().slice(0, 10),
          endDate: s.endDate.toISOString().slice(0, 10),
          isActive: s.isActive,
        }))}
        classes={classes.map((c) => ({
          id: c.id,
          name: c.name,
          nameBn: c.nameBn,
          level: c.level,
          sortOrder: c.sortOrder,
          sections: c.sections.map((s) => ({ id: s.id, name: s.name })),
          subjects: c.subjects.map((sub) => ({
            id: sub.id,
            code: sub.code,
            name: sub.name,
            nameBn: sub.nameBn,
            maxMarks: sub.maxMarks,
            isOptional: sub.isOptional,
          })),
        }))}
      />
    </div>
  );
}
