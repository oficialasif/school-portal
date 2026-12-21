import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { AcademicV2Manager } from "@/components/principal/academic-v2-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalGroupsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);

  const [sessions, classes, groups] = await Promise.all([
    prisma.academicSession.findMany({
      where: { schoolId: actor.schoolId },
      orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      select: { id: true, name: true, isActive: true },
    }),
    prisma.schoolClass.findMany({
      where: { schoolId: actor.schoolId, isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        level: true,
        sections: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        },
      },
    }),
    prisma.academicGroup.findMany({
      where: { schoolId: actor.schoolId, isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, nameBn: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Levels, Groups &amp; Bulk Tools
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Configure education levels, enforce the Primary portal policy, manage departments,
          promote classes, and import students in bulk.
        </p>
      </div>

      <AcademicV2Manager sessions={sessions} classes={classes} groups={groups} />
    </div>
  );
}
