import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

const BLOCKED_PROBE_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/\.ssh/i,
  /^\/\.htaccess/i,
  /^\/wp-admin/i,
  /^\/wp-login/i,
  /^\/wp-content/i,
  /^\/phpmyadmin/i,
  /^\/pma/i,
  /^\/xmlrpc\.php/i,
  /^\/server-status/i,
  /^\/actuator/i,
  /\.php$/i,
  /\.asp(x)?$/i,
  /\.jsp$/i,
];

function hasBetterAuthSessionCookie(request: NextRequest): boolean {
  const cookies = request.cookies.getAll();
  return cookies.some(
    (c) =>
      c.name === "better-auth.session_token" ||
      c.name === "__Secure-better-auth.session_token" ||
      c.name.endsWith(".session_token")
  );
}

function buildNotFoundResponse(): NextResponse {
  return new NextResponse("Not Found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function buildRateLimitResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: "Too many requests. Please slow down and try again shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Silently drop common automated scanner / exploit probe paths
  if (BLOCKED_PROBE_PATTERNS.some((re) => re.test(pathname))) {
    return buildNotFoundResponse();
  }

  const clientIp = getClientIpFromHeaders(request.headers);

  // 2. Hide admin portal from unauthenticated discovery (returns 404 instead of 307 to /login)
  // Full DB-backed role verification still runs inside every /admin Server Component page.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const adminLimit = checkRateLimit(clientIp, {
      namespace: "proxy:admin",
      limit: 60,
      windowMs: 60_000,
    });
    if (!adminLimit.allowed) {
      return buildRateLimitResponse(adminLimit.retryAfterSeconds);
    }
    if (!hasBetterAuthSessionCookie(request)) {
      return buildNotFoundResponse();
    }
  }

  // 3. Apply per-IP rate limiting to API routes
  if (pathname.startsWith("/api/")) {
    let limitConfig = { namespace: "proxy:api", limit: 120, windowMs: 60_000 };

    if (pathname.startsWith("/api/auth/")) {
      limitConfig = { namespace: "proxy:api:auth", limit: 40, windowMs: 60_000 };
    } else if (pathname.startsWith("/api/upload")) {
      limitConfig = { namespace: "proxy:api:upload", limit: 15, windowMs: 60_000 };
    } else if (pathname.startsWith("/api/directory/search")) {
      limitConfig = { namespace: "proxy:api:search", limit: 60, windowMs: 60_000 };
    } else if (pathname === "/api/health") {
      limitConfig = { namespace: "proxy:api:health", limit: 300, windowMs: 60_000 };
    }

    const result = checkRateLimit(clientIp, limitConfig);
    if (!result.allowed) {
      return buildRateLimitResponse(result.retryAfterSeconds);
    }

    const response = NextResponse.next();
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("X-RateLimit-Limit", String(result.limit));
    response.headers.set("X-RateLimit-Remaining", String(result.remaining));
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Run on all paths except Next.js static assets and image optimization files.
     */
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|images/).*)",
  ],
};
