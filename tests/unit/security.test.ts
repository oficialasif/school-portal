import { beforeEach, describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { safeRedirectPath } from "@/lib/auth/routes";
import {
  sanitizeUploadFilename,
  validateUploadedFileSignature,
} from "@/lib/security/file-check";
import {
  checkRateLimit,
  getClientIpFromHeaders,
  resetRateLimitStore,
} from "@/lib/security/rate-limit";
import {
  escapeCsvCell,
  sanitizeHexColor,
  sanitizeInternalHref,
} from "@/lib/security/sanitize";
import { themeToCssVars } from "@/lib/theme/presets";
import { passwordSchema } from "@/lib/validation/password";
import { safeAttachmentUrlSchema } from "@/lib/validation/url";

describe("security: rate limiter (DoS & brute-force protection)", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within limit and blocks once exceeded", () => {
    const config = { namespace: "test:login", limit: 3, windowMs: 60_000 };
    const t0 = 1_000_000;

    expect(checkRateLimit("203.0.113.10", config, t0).allowed).toBe(true);
    expect(checkRateLimit("203.0.113.10", config, t0 + 100).allowed).toBe(true);
    expect(checkRateLimit("203.0.113.10", config, t0 + 200).allowed).toBe(true);

    const blocked = checkRateLimit("203.0.113.10", config, t0 + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Independent IP is not affected
    expect(checkRateLimit("203.0.113.11", config, t0 + 300).allowed).toBe(true);
  });

  it("resets cleanly after the window expires", () => {
    const config = { namespace: "test:window", limit: 1, windowMs: 5_000 };
    const t0 = 2_000_000;

    expect(checkRateLimit("10.0.0.1", config, t0).allowed).toBe(true);
    expect(checkRateLimit("10.0.0.1", config, t0 + 1_000).allowed).toBe(false);
    expect(checkRateLimit("10.0.0.1", config, t0 + 5_001).allowed).toBe(true);
  });

  it("extracts client IP safely from proxy headers", () => {
    const h1 = new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" });
    expect(getClientIpFromHeaders(h1)).toBe("198.51.100.2");

    const h2 = new Headers({ "x-real-ip": "192.0.2.5" });
    expect(getClientIpFromHeaders(h2)).toBe("192.0.2.5");

    expect(getClientIpFromHeaders(new Headers())).toBe("local");
  });
});

describe("security: upload magic-byte & extension validation", () => {
  it("accepts genuine PDF, PNG, JPEG, WebP, and plain text files", () => {
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    expect(validateUploadedFileSignature(pdf, "application/pdf", "notice.pdf")).toEqual({
      ok: true,
    });

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validateUploadedFileSignature(png, "image/png", "logo.png")).toEqual({
      ok: true,
    });

    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(validateUploadedFileSignature(jpeg, "image/jpeg", "photo.jpg")).toEqual({
      ok: true,
    });

    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(validateUploadedFileSignature(webp, "image/webp", "banner.webp")).toEqual({
      ok: true,
    });

    const txt = new TextEncoder().encode("Exam starts at 10:00 AM.");
    expect(validateUploadedFileSignature(txt, "text/plain", "note.txt")).toEqual({
      ok: true,
    });
  });

  it("blocks disguised HTML/script payloads spoofing allowed MIME types", () => {
    const xssPayload = new TextEncoder().encode("<script>alert(1)</script>");
    expect(validateUploadedFileSignature(xssPayload, "image/png", "evil.png").ok).toBe(false);
    expect(validateUploadedFileSignature(xssPayload, "application/pdf", "evil.pdf").ok).toBe(false);
    expect(validateUploadedFileSignature(xssPayload, "text/plain", "evil.txt").ok).toBe(false);
  });

  it("blocks dangerous extensions and mismatched filenames", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateUploadedFileSignature(png, "image/png", "shell.php").ok).toBe(false);
    expect(validateUploadedFileSignature(png, "image/png", "vector.svg").ok).toBe(false);
    expect(validateUploadedFileSignature(png, "image/png", "page.html").ok).toBe(false);
    expect(validateUploadedFileSignature(png, "image/png", "wrong.pdf").ok).toBe(false);
  });

  it("sanitizes path traversal characters in uploaded filenames", () => {
    expect(sanitizeUploadFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeUploadFilename("my report (2026)..pdf")).toBe("my_report__2026_.pdf");
  });
});

describe("security: XSS, CSS injection, redirect & formula neutralization", () => {
  it("sanitizes CSS hex colors to prevent style injection", () => {
    expect(sanitizeHexColor("#FF6B35", "#000000")).toBe("#FF6B35");
    expect(sanitizeHexColor("red; background:url(javascript:alert(1))", "#121518")).toBe(
      "#121518"
    );

    const vars = themeToCssVars({
      brandSoft: "expression(alert(1))",
      brandBright: "#16B88D",
      brandPrimary: "javascript:void(0)",
      brandDeep: "#121518",
    }) as Record<string, string>;

    expect(vars["--brand-soft"]).toBe("#FFF3EC");
    expect(vars["--brand-primary"]).toBe("#FF6B35");
    expect(vars["--brand-bright"]).toBe("#16B88D");
  });

  it("blocks javascript:, data:, vbscript:, and protocol-relative URLs", () => {
    expect(safeAttachmentUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeAttachmentUrlSchema.safeParse("data:text/html,<script>alert(1)</script>").success).toBe(false);
    expect(safeAttachmentUrlSchema.safeParse("vbscript:msgbox(1)").success).toBe(false);
    expect(safeAttachmentUrlSchema.safeParse("https://drive.google.com/file/d/123").success).toBe(true);

    expect(sanitizeInternalHref("/principal/notices")).toBe("/principal/notices");
    expect(sanitizeInternalHref("//evil.example")).toBeNull();
    expect(sanitizeInternalHref("javascript:alert(1)")).toBeNull();
    expect(sanitizeInternalHref("/\\evil")).toBeNull();
    expect(sanitizeInternalHref("https://evil.example")).toBeNull();

    expect(safeRedirectPath("//evil.example")).toBeNull();
    expect(safeRedirectPath("javascript:alert(1)")).toBeNull();
  });

  it("neutralizes spreadsheet formula injection in CSV cells", () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvCell("+1+1")).toBe('"\'+1+1"');
    expect(escapeCsvCell("Normal Name")).toBe('"Normal Name"');
  });
});

describe("security: route discovery & credential policy", () => {
  it("does not advertise internal portal paths in robots.txt", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const disallowed = rules.flatMap((r) =>
      Array.isArray(r.disallow) ? r.disallow : r.disallow ? [r.disallow] : []
    );

    expect(disallowed).not.toContain("/admin/");
    expect(disallowed).not.toContain("/principal/");
    expect(disallowed).not.toContain("/teacher/");
    expect(disallowed).not.toContain("/accountant/");
    expect(disallowed).not.toContain("/student/");
    expect(disallowed).not.toContain("/guardian/");
  });

  it("rejects common weak and oversized passwords", () => {
    expect(passwordSchema.safeParse("admin123").success).toBe(false);
    expect(passwordSchema.safeParse("password123").success).toBe(false);
    expect(passwordSchema.safeParse("A1!" + "a".repeat(200)).success).toBe(false);
    expect(passwordSchema.safeParse("Strong#Pass2026").success).toBe(true);
  });
});
