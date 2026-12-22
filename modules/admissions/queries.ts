import { prisma } from "@/lib/db/prisma";

export async function getPublicAdmissionCyclesForSchool(slug: string) {
  const school = await prisma.school.findFirst({
    where: { slug, isActive: true, isPublicListed: true },
    select: {
      id: true,
      slug: true,
      name: true,
      nameBn: true,
      eiin: true,
      location: true,
      admissionCycles: {
        where: {
          isPublished: true,
          closesAt: { gte: new Date() },
        },
        orderBy: { closesAt: "asc" },
        select: {
          id: true,
          title: true,
          seatLimit: true,
          feePaisa: true,
          opensAt: true,
          closesAt: true,
          requirements: true,
          schoolClass: { select: { id: true, name: true, nameBn: true } },
          session: { select: { id: true, name: true } },
          _count: { select: { applications: true } },
        },
      },
    },
  });

  if (!school) return null;

  return {
    ...school,
    admissionCycles: school.admissionCycles.map((c) => ({
      ...c,
      opensAt: c.opensAt.toISOString(),
      closesAt: c.closesAt.toISOString(),
      applicationCount: c._count.applications,
    })),
  };
}

export async function getPrincipalAdmissionsData(schoolId: string) {
  const [sessions, classes, cycles, applications] = await Promise.all([
    prisma.academicSession.findMany({
      where: { schoolId },
      orderBy: [{ isActive: "desc" }, { startDate: "desc" }],
      select: { id: true, name: true, isActive: true },
    }),
    prisma.schoolClass.findMany({
      where: { schoolId, isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        sections: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        },
      },
    }),
    prisma.admissionCycle.findMany({
      where: { schoolId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        seatLimit: true,
        feePaisa: true,
        opensAt: true,
        closesAt: true,
        requirements: true,
        isPublished: true,
        session: { select: { id: true, name: true } },
        schoolClass: { select: { id: true, name: true } },
        _count: { select: { applications: true } },
      },
    }),
    prisma.admissionApplication.findMany({
      where: { schoolId },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        trackingCode: true,
        studentName: true,
        studentNameBn: true,
        gender: true,
        previousSchool: true,
        previousResult: true,
        guardianName: true,
        guardianPhone: true,
        guardianEmail: true,
        documentUrl: true,
        status: true,
        reviewNote: true,
        feePaid: true,
        enrolledStudentId: true,
        createdAt: true,
        cycle: {
          select: {
            id: true,
            title: true,
            classId: true,
            schoolClass: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  return {
    sessions,
    classes,
    cycles: cycles.map((c) => ({
      ...c,
      opensAt: c.opensAt.toISOString(),
      closesAt: c.closesAt.toISOString(),
      applicationCount: c._count.applications,
    })),
    applications: applications.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString().slice(0, 10),
    })),
  };
}
