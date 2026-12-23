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
            feePaisa: true,
            schoolClass: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  const appIds = applications.map((a) => a.id);
  const paymentIntents =
    appIds.length > 0
      ? await prisma.paymentIntent.findMany({
          where: {
            schoolId,
            admissionApplicationId: { in: appIds },
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            admissionApplicationId: true,
            provider: true,
            gatewayRef: true,
            amountPaisa: true,
            status: true,
            verifiedAt: true,
          },
        })
      : [];

  const latestPaymentByApp = new Map<string, (typeof paymentIntents)[number]>();
  for (const intent of paymentIntents) {
    if (
      intent.admissionApplicationId &&
      !latestPaymentByApp.has(intent.admissionApplicationId)
    ) {
      latestPaymentByApp.set(intent.admissionApplicationId, intent);
    }
  }

  return {
    sessions,
    classes,
    cycles: cycles.map((c) => ({
      ...c,
      opensAt: c.opensAt.toISOString(),
      closesAt: c.closesAt.toISOString(),
      applicationCount: c._count.applications,
    })),
    applications: applications.map((a) => {
      const intent = latestPaymentByApp.get(a.id);
      return {
        ...a,
        createdAt: a.createdAt.toISOString().slice(0, 10),
        payment: intent
          ? {
              provider: intent.provider,
              gatewayRef: intent.gatewayRef,
              amountPaisa: intent.amountPaisa,
              status: intent.status,
              verifiedAt: intent.verifiedAt?.toISOString().slice(0, 10) ?? null,
            }
          : null,
      };
    }),
  };
}
