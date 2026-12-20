import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { StaffManager } from "@/components/principal/staff-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalStaffPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = { id: actor.schoolId };
  const [staff, classes, assignments] = await Promise.all([
    prisma.staffProfile.findMany({ where: { schoolId: school.id }, orderBy: { createdAt: "desc" } }),
    prisma.schoolClass.findMany({
      where: { schoolId: school.id },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        sections: { orderBy: { name: "asc" } },
        subjects: { orderBy: { name: "asc" } },
      },
    }),
    prisma.teacherAssignment.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
      include: { staff: true, schoolClass: true, section: true, subject: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-[26px] font-medium tracking-tight text-foreground">
        Teachers & staff
      </h1>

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
          subjects: c.subjects.map((sub) => ({ id: sub.id, name: sub.name })),
        }))}
        assignments={assignments.map((a) => ({
          id: a.id,
          staffName: a.staff.fullName,
          className: a.schoolClass.name,
          sectionName: a.section.name,
          subjectName: a.subject?.name ?? "All",
        }))}
      />
    </div>
  );
}
