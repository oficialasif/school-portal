"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";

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
