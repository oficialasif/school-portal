import type { UserRole } from "@/generated/prisma/enums";

export function getPortalHomeForRole(role: string | null | undefined): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "PRINCIPAL":
      return "/principal";
    case "TEACHER":
      return "/teacher";
    case "ACCOUNTANT":
      return "/accountant";
    case "STUDENT":
      return "/student";
    case "GUARDIAN":
      return "/guardian";
    default:
      return "/login";
  }
}

export function getRequiredRolesForPath(pathname: string): UserRole[] | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return ["ADMIN"];
  if (pathname === "/principal" || pathname.startsWith("/principal/")) return ["PRINCIPAL"];
  if (pathname === "/teacher" || pathname.startsWith("/teacher/")) return ["TEACHER"];
  if (pathname === "/accountant" || pathname.startsWith("/accountant/")) return ["ACCOUNTANT"];
  if (pathname === "/student" || pathname.startsWith("/student/")) return ["STUDENT"];
  if (pathname === "/guardian" || pathname.startsWith("/guardian/")) return ["GUARDIAN"];
  return null;
}

export function safeRedirectPath(input: string | null | undefined): string | null {
  if (!input) return null;
  if (!input.startsWith("/") || input.startsWith("//")) return null;
  if (input.includes("\\")) return null;
  return input;
}
