import { prisma } from "@/lib/db/prisma";
import { getActiveSession } from "@/lib/db/context";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StudentsManager } from "@/components/principal/students-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalStudentsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = { id: actor.schoolId };
  const session = await getActiveSession(school.id);

  const [classes, enrollments] = await Promise.all([
    prisma.schoolClass.findMany({
      where: { schoolId: school.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { sections: { orderBy: { name: "asc" } } },
    }),
    prisma.enrollment.findMany({
      where: { schoolId: school.id, sessionId: session?.id },
      orderBy: { enrolledAt: "desc" },
      include: {
        student: { include: { guardianLinks: { include: { guardian: true }, take: 1 } } },
        schoolClass: true,
        section: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Students & admission
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          Session {session?.name ?? "—"}
        </span>
      </div>

      <StudentsManager
        classes={classes.map((c) => ({
          id: c.id,
          name: c.name,
          sections: c.sections.map((s) => ({ id: s.id, name: s.name })),
        }))}
        students={enrollments.map((enr) => {
          const g = enr.student.guardianLinks[0]?.guardian;
          return {
            id: enr.student.id,
            studentCode: enr.student.studentCode,
            fullName: enr.student.fullName,
            className: enr.schoolClass.name,
            sectionName: enr.section.name,
            rollNumber: enr.rollNumber,
            guardianName: g?.fullName ?? "—",
            guardianPhone: g?.phone ?? "—",
            status: enr.student.status,
          };
        })}
      />
    </div>
  );
}
