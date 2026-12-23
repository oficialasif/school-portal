import { cache } from "react";
import { prisma } from "@/lib/db/prisma";

export const ensureSiteConfig = cache(async () => {
  const existing = await prisma.siteConfig.findUnique({
    where: { key: "default" },
  });
  if (existing) return existing;

  return prisma.siteConfig.create({
    data: {
      key: "default",
      siteName: "School Portal",
      brandSoft: "#FFF3EC",
      brandBright: "#16B88D",
      brandPrimary: "#FF6B35",
      brandDeep: "#121518",
      maintenanceMode: false,
      enableGuardianPortal: true,
      enableStudentPortal: true,
      enableOnlinePayments: false,
      appVersion: "1.0.0",
    },
  });
});

export async function ensureDefaultSchool() {
  const existing = await prisma.school.findFirst({
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;

  const school = await prisma.school.create({
    data: {
      code: "SCH-001",
      slug: "main-school",
      name: "Model High School",
      timezone: "Asia/Dhaka",
      currency: "BDT",
      defaultLanguage: "en",
    },
  });

  await prisma.academicSession.create({
    data: {
      schoolId: school.id,
      name: "2026",
      startDate: new Date("2026-01-01T00:00:00.000Z"),
      endDate: new Date("2026-12-31T00:00:00.000Z"),
      isActive: true,
    },
  });

  return school;
}

export const getActiveSession = cache(async (schoolId: string) => {
  const active = await prisma.academicSession.findFirst({
    where: { schoolId, isActive: true },
    orderBy: { createdAt: "desc" },
  });
  if (active) return active;

  return prisma.academicSession.findFirst({
    where: { schoolId },
    orderBy: { startDate: "desc" },
  });
});
