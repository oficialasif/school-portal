import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StaffManager } from "@/components/principal/staff-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalStaffPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = { id: actor.schoolId };
  const [staff, classes, assignments] = await Promise.all([
    prisma.staffProfile.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.schoolClass.findMany({
      where: { schoolId: school.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        sections: { orderBy: { name: "asc" } },
        subjects: { orderBy: { code: "asc" } },
      },
    }),
    prisma.teacherAssignment.findMany({
      where: { schoolId: school.id },
      orderBy: [
        { schoolClass: { sortOrder: "asc" } },
        { section: { name: "asc" } },
        { isClassTeacher: "desc" },
      ],
      include: { staff: true, schoolClass: true, section: true, subject: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Teachers &amp; staff
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Add staff with preset designations and organize teacher assignments by class, section, and subject.
        </p>
      </div>

      <StaffManager
        staff={staff.map((st) => ({
          id: st.id,
          employeeCode: st.employeeCode,
          fullName: st.fullName,
          designation: st.designation,
          phone: st.phone,
        }))}
        classes={classes.map((c) => ({
          id: c.id,
          name: c.name,
          sections: c.sections.map((s) => ({ id: s.id, name: s.name })),
          subjects: c.subjects.map((sub) => ({
            id: sub.id,
            code: sub.code,
            name: sub.name,
          })),
        }))}
        assignments={assignments.map((a) => ({
          id: a.id,
          staffId: a.staffId,
          staffName: a.staff.fullName,
          staffDesignation: a.staff.designation,
          classId: a.classId,
          className: a.schoolClass.name,
          sectionId: a.sectionId,
          sectionName: a.section.name,
          subjectId: a.subjectId,
          subjectCode: a.subject?.code ?? null,
          subjectName: a.subject?.name ?? "All / Class Teacher",
          isClassTeacher: a.isClassTeacher,
        }))}
      />
    </div>
  );
}
