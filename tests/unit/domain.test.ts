import { describe, expect, it } from "vitest";
import { calculateGrade } from "@/lib/utils/grading";
import { bdtToPaisa, formatBdtFromPaisa } from "@/lib/utils/money";
import { evaluatePasswordStrength, passwordSchema } from "@/lib/validation/password";
import {
  getPortalHomeForRole,
  getRequiredRolesForPath,
  safeRedirectPath,
} from "@/lib/auth/routes";
import { getSchoolTodayDate } from "@/lib/utils/date";

describe("grading calculation", () => {
  it("calculates SSC GPA 5.0 grades accurately", () => {
    expect(calculateGrade(85, 100)).toEqual({ grade: "A+", gpa: 5.0 });
    expect(calculateGrade(72, 100)).toEqual({ grade: "A", gpa: 4.0 });
    expect(calculateGrade(60, 100)).toEqual({ grade: "A-", gpa: 3.5 });
    expect(calculateGrade(32, 100)).toEqual({ grade: "F", gpa: 0.0 });
  });
});

describe("money helpers (integer paisa)", () => {
  it("converts BDT to paisa without float drift", () => {
    expect(bdtToPaisa(2400)).toBe(240000);
    expect(bdtToPaisa(19.99)).toBe(1999);
    expect(formatBdtFromPaisa(240000)).toBe("৳2,400");
  });
});

describe("password policy (security.md)", () => {
  it("rejects short and weak passwords", () => {
    expect(passwordSchema.safeParse("abc12").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse("password").success).toBe(false);
  });

  it("accepts strong 8+ char passwords", () => {
    expect(passwordSchema.safeParse("School#26").success).toBe(true);
    expect(evaluatePasswordStrength("School#2026!").label).toBe("Strong");
  });
});

describe("auth routing & RBAC guards", () => {
  it("maps every role to its home portal", () => {
    expect(getPortalHomeForRole("ADMIN")).toBe("/admin");
    expect(getPortalHomeForRole("PRINCIPAL")).toBe("/principal");
    expect(getPortalHomeForRole("TEACHER")).toBe("/teacher");
    expect(getPortalHomeForRole("ACCOUNTANT")).toBe("/accountant");
    expect(getPortalHomeForRole("STUDENT")).toBe("/student");
    expect(getPortalHomeForRole("GUARDIAN")).toBe("/guardian");
    expect(getPortalHomeForRole("UNKNOWN")).toBe("/login");
  });

  it("returns required roles for protected portals", () => {
    expect(getRequiredRolesForPath("/admin")).toEqual(["ADMIN"]);
    expect(getRequiredRolesForPath("/principal/students")).toEqual(["PRINCIPAL"]);
    expect(getRequiredRolesForPath("/teacher")).toEqual(["TEACHER"]);
    expect(getRequiredRolesForPath("/accountant/receipts")).toEqual(["ACCOUNTANT"]);
    expect(getRequiredRolesForPath("/student")).toEqual(["STUDENT"]);
    expect(getRequiredRolesForPath("/guardian/leave")).toEqual(["GUARDIAN"]);
    expect(getRequiredRolesForPath("/privacy")).toBeNull();
  });

  it("blocks open redirect URLs", () => {
    expect(safeRedirectPath("/principal")).toBe("/principal");
    expect(safeRedirectPath("//evil.com")).toBeNull();
    expect(safeRedirectPath("https://evil.com")).toBeNull();
    expect(safeRedirectPath("/\\evil")).toBeNull();
  });
});

describe("school timezone date helper", () => {
  it("formats today as YYYY-MM-DD in Asia/Dhaka", () => {
    expect(getSchoolTodayDate("Asia/Dhaka")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
