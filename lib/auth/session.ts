import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db/prisma";
import { getPortalHomeForRole } from "@/lib/auth/routes";
import type { UserRole } from "@/generated/prisma/enums";

export interface AuthenticatedContext {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  schoolId: string | null;
  mustChangePassword: boolean;
}

export interface SchoolAuthenticatedContext extends AuthenticatedContext {
  schoolId: string;
}

function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string; cause?: { code?: string } };
  const msg = err.message ?? "";
  return (
    err.code === "P1017" ||
    err.code === "P1001" ||
    err.code === "ECONNRESET" ||
    err.cause?.code === "P1017" ||
    err.cause?.code === "ECONNRESET" ||
    msg.includes("Failed to get session") ||
    msg.includes("Server has closed the connection")
  );
}

/**
 * Fetches the active Better Auth session and verifies the user record is still active in Postgres.
 * Wrapped in React `cache()` so layout + page share ONE DB round-trip per request.
 * Retries once on transient serverless Postgres connection drops (e.g. Neon P1017).
 */
export const getCurrentUser = cache(async (): Promise<AuthenticatedContext | null> => {
  const reqHeaders = await headers();
  let session: Awaited<ReturnType<typeof auth.api.getSession>> = null;

  try {
    session = await auth.api.getSession({ headers: reqHeaders });
  } catch (error) {
    if (!isTransientDbError(error)) throw error;
    session = await auth.api.getSession({ headers: reqHeaders });
  }

  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      schoolId: true,
      isActive: true,
      mustChangePassword: true,
    },
  });

  if (!user || !user.isActive) return null;

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    schoolId: user.schoolId,
    mustChangePassword: user.mustChangePassword,
  };
});

/**
 * Guard for Server Actions requiring an authenticated user with one of the allowed roles.
 * Returns null if unauthorized; callers should return `{ ok: false, error: "Unauthorized" }`.
 */
export async function requireActionRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (!allowedRoles.includes(user.role)) return null;
  return user;
}

/**
 * Guard for school-scoped Server Actions. Guarantees non-null `schoolId` from the database user.
 */
export async function requireSchoolActionRole(
  allowedRoles: readonly UserRole[]
): Promise<SchoolAuthenticatedContext | null> {
  const user = await requireActionRole(allowedRoles);
  if (!user || !user.schoolId) return null;
  return { ...user, schoolId: user.schoolId };
}

/**
 * Guard for Server Component pages.
 * Redirects unauthenticated visitors to `/login`.
 * For `/admin`, returns 404 to unauthorized roles (per security.md).
 * For other portals, redirects to the signed-in user's home portal.
 */
export async function requirePageRole(
  allowedRoles: readonly UserRole[],
  options?: { notFoundOnForbidden?: boolean }
): Promise<AuthenticatedContext> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!allowedRoles.includes(user.role)) {
    if (options?.notFoundOnForbidden) {
      notFound();
    }
    redirect(getPortalHomeForRole(user.role));
  }
  return user;
}

export async function requireSchoolPageRole(
  allowedRoles: readonly UserRole[]
): Promise<SchoolAuthenticatedContext> {
  const user = await requirePageRole(allowedRoles);
  if (!user.schoolId) {
    redirect("/login");
  }
  return { ...user, schoolId: user.schoolId };
}
