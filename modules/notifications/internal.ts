import { prisma } from "@/lib/db/prisma";
import { sanitizeInternalHref } from "@/lib/security/sanitize";
import type { UserRole } from "@/generated/prisma/enums";

/**
 * Internal server-only helper (NOT a Server Action!).
 * Never place inside a `"use server"` file so it cannot be invoked directly over HTTP.
 */
export async function notifySchoolRoles(params: {
  schoolId: string;
  roles: UserRole[];
  title: string;
  body?: string;
  href?: string;
}) {
  const users = await prisma.user.findMany({
    where: {
      schoolId: params.schoolId,
      isActive: true,
      role: { in: params.roles },
    },
    select: { id: true },
    take: 200,
  });

  if (users.length === 0) return;

  const safeHref = sanitizeInternalHref(params.href);

  await prisma.notification.createMany({
    data: users.map((u) => ({
      schoolId: params.schoolId,
      userId: u.id,
      title: params.title.slice(0, 120),
      body: params.body?.slice(0, 240) ?? null,
      href: safeHref,
    })),
  });
}

/**
 * Internal server-only helper (NOT a Server Action!).
 * Notifies enrolled students & their verified guardians in a section.
 */
export async function notifySectionStudentsAndGuardians(params: {
  schoolId: string;
  sessionId: string;
  classId: string;
  sectionId: string;
  title: string;
  body?: string;
  studentHref?: string;
  guardianHref?: string;
}) {
  const enrollments = await prisma.enrollment.findMany({
    where: {
      schoolId: params.schoolId,
      sessionId: params.sessionId,
      classId: params.classId,
      sectionId: params.sectionId,
    },
    select: {
      student: {
        select: {
          userId: true,
          guardianLinks: {
            where: { isVerified: true },
            select: { guardian: { select: { userId: true } } },
          },
        },
      },
    },
    take: 200,
  });

  const rows: {
    schoolId: string;
    userId: string;
    title: string;
    body: string | null;
    href: string | null;
  }[] = [];
  const seen = new Set<string>();
  const safeStudentHref = sanitizeInternalHref(params.studentHref ?? "/student/routine");
  const safeGuardianHref = sanitizeInternalHref(params.guardianHref ?? "/guardian");

  for (const enr of enrollments) {
    const suid = enr.student.userId;
    if (suid && !seen.has(suid)) {
      seen.add(suid);
      rows.push({
        schoolId: params.schoolId,
        userId: suid,
        title: params.title.slice(0, 120),
        body: params.body?.slice(0, 240) ?? null,
        href: safeStudentHref,
      });
    }
    for (const link of enr.student.guardianLinks) {
      const guid = link.guardian.userId;
      if (guid && !seen.has(guid)) {
        seen.add(guid);
        rows.push({
          schoolId: params.schoolId,
          userId: guid,
          title: params.title.slice(0, 120),
          body: params.body?.slice(0, 240) ?? null,
          href: safeGuardianHref,
        });
      }
    }
  }

  if (rows.length > 0) {
    await prisma.notification.createMany({ data: rows });
  }
}
