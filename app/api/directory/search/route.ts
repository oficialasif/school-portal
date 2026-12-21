import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const clientIp = getClientIpFromHeaders(request.headers);
  const rateLimit = checkRateLimit(clientIp, {
    namespace: "api:directory:search",
    limit: 60,
    windowMs: 60_000,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { results: [], error: "Too many search requests" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 1 || q.length > 80) {
    return NextResponse.json({ results: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const schools = await prisma.school.findMany({
      where: {
        isActive: true,
        isPublicListed: true,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { nameBn: { contains: q, mode: "insensitive" } },
          { eiin: { contains: q, mode: "insensitive" } },
          { code: { contains: q, mode: "insensitive" } },
          { district: { contains: q, mode: "insensitive" } },
          { upazila: { contains: q, mode: "insensitive" } },
          { location: { contains: q, mode: "insensitive" } },
        ],
      },
      orderBy: [{ isVerified: "desc" }, { name: "asc" }],
      take: 6,
      select: {
        id: true,
        slug: true,
        name: true,
        nameBn: true,
        eiin: true,
        district: true,
        upazila: true,
        location: true,
        institutionType: true,
        isVerified: true,
      },
    });

    return NextResponse.json({ results: schools });
  } catch {
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
