"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import type { UserRole } from "@/generated/prisma/enums";

export async function getMyNotificationsAction() {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false as const, items: [], unreadCount: 0 };

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: actor.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        title: true,
        body: true,
        href: true,
        isRead: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({
      where: { userId: actor.userId, isRead: false },
    }),
  ]);

  return {
    ok: true as const,
    unreadCount,
    items: items.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      href: n.href,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    })),
  };
}

export async function markNotificationReadAction(notificationId: string) {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false };

  const parsed = z.string().uuid().safeParse(notificationId);
  if (!parsed.success) return { ok: false };

  await prisma.notification.updateMany({
    where: { id: parsed.data, userId: actor.userId },
    data: { isRead: true },
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction() {
  const actor = await getCurrentUser();
  if (!actor) return { ok: false };

  await prisma.notification.updateMany({
    where: { userId: actor.userId, isRead: false },
    data: { isRead: true },
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Internal server helper — notifies all active users with given roles inside a school.
 * Keeps DB footprint tiny by only storing short title/body/href strings.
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

  await prisma.notification.createMany({
    data: users.map((u) => ({
      schoolId: params.schoolId,
      userId: u.id,
      title: params.title.slice(0, 120),
      body: params.body?.slice(0, 240) ?? null,
      href: params.href ?? null,
    })),
  });
}

/**
 * Internal server helper — notifies enrolled students & their verified guardians in a section.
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

  for (const enr of enrollments) {
    const suid = enr.student.userId;
    if (suid && !seen.has(suid)) {
      seen.add(suid);
      rows.push({
        schoolId: params.schoolId,
        userId: suid,
        title: params.title.slice(0, 120),
        body: params.body?.slice(0, 240) ?? null,
        href: params.studentHref ?? "/student/routine",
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
          href: params.guardianHref ?? "/guardian",
        });
      }
    }
  }

  if (rows.length > 0) {
    await prisma.notification.createMany({ data: rows });
  }
}
