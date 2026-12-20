import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not configured in .env.local");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const REMOVED_DEMO_EMAILS = [
  "principal@school.test",
  "teacher@school.test",
  "accountant@school.test",
  "student@school.test",
  "guardian@school.test",
];

async function main() {
  console.log("Bootstrapping Admin-only account and base school record...");

  // 1. SiteConfig
  await prisma.siteConfig.upsert({
    where: { key: "default" },
    update: {},
    create: {
      key: "default",
      siteName: "School Portal",
      brandSoft: "#FFF3EC",
      brandBright: "#16B88D",
      brandPrimary: "#FF6B35",
      brandDeep: "#121518",
      maintenanceMode: false,
      allowRegistration: false,
      enableGuardianPortal: true,
      enableStudentPortal: true,
      enableOnlinePayments: false,
      appVersion: "1.0.0",
    },
  });

  // 2. Default school + active session (so Admin can issue a Principal for it)
  const school =
    (await prisma.school.findFirst({ orderBy: { createdAt: "asc" } })) ??
    (await prisma.school.create({
      data: {
        code: "SCH-001",
        slug: "main-school",
        name: "Model High School",
        timezone: "Asia/Dhaka",
        currency: "BDT",
        defaultLanguage: "en",
      },
    }));

  const hasActiveSession = await prisma.academicSession.findFirst({
    where: { schoolId: school.id, isActive: true },
  });
  if (!hasActiveSession) {
    await prisma.academicSession.upsert({
      where: { schoolId_name: { schoolId: school.id, name: "2026" } },
      update: { isActive: true },
      create: {
        schoolId: school.id,
        name: "2026",
        startDate: new Date("2026-01-01T00:00:00.000Z"),
        endDate: new Date("2026-12-31T00:00:00.000Z"),
        isActive: true,
      },
    });
  }

  // 3. Remove previous non-admin demo user accounts (onDelete: Cascade clears sessions & accounts; SetNull preserves school records)
  const deleted = await prisma.user.deleteMany({
    where: { email: { in: REMOVED_DEMO_EMAILS } },
  });
  console.log(`Removed ${deleted.count} non-admin demo user account(s).`);

  // 4. Upsert ONLY the Platform Admin account
  const adminEmail = "admin@school.test";
  const adminPassword = "Admin#2026!";
  const passwordHash = await hashPassword(adminPassword);

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  const admin = existingAdmin
    ? await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          name: "Platform Admin",
          role: "ADMIN",
          schoolId: null,
          isActive: true,
          emailVerified: true,
          mustChangePassword: false,
        },
      })
    : await prisma.user.create({
        data: {
          name: "Platform Admin",
          email: adminEmail,
          role: "ADMIN",
          schoolId: null,
          isActive: true,
          emailVerified: true,
          mustChangePassword: false,
        },
      });

  const existingCred = await prisma.account.findFirst({
    where: { userId: admin.id, providerId: "credential" },
  });

  if (existingCred) {
    await prisma.account.update({
      where: { id: existingCred.id },
      data: { password: passwordHash },
    });
  } else {
    await prisma.account.create({
      data: {
        accountId: admin.id,
        providerId: "credential",
        userId: admin.id,
        password: passwordHash,
      },
    });
  }

  console.log("Seed complete! Only Admin account exists:");
  console.log(`  ADMIN -> ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
