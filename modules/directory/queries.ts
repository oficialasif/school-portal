import { prisma } from "@/lib/db/prisma";
import { BANGLADESH_DISTRICTS } from "@/lib/constants/bangladesh";
import type { EducationLevel, InstitutionType } from "@/generated/prisma/enums";

export interface PublicDirectoryFilters {
  q?: string;
  district?: string;
  type?: InstitutionType | "ALL";
  level?: EducationLevel | "ALL";
  verifiedOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface PublicSchoolCard {
  id: string;
  slug: string;
  eiin: string | null;
  name: string;
  nameBn: string | null;
  institutionType: InstitutionType;
  levels: EducationLevel[];
  division: string | null;
  district: string | null;
  upazila: string | null;
  location: string | null;
  logoUrl: string | null;
  establishedYear: number | null;
  isVerified: boolean;
  studentCount: number;
  teacherCount: number;
  latestPassRate: number | null;
  latestResultYear: number | null;
}

export async function searchPublicSchools(filters: PublicDirectoryFilters = {}) {
  const q = filters.q?.trim();
  const district = filters.district?.trim();
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(24, Math.max(6, filters.pageSize ?? 12));

  const where = {
    isActive: true,
    isPublicListed: true,
    ...(filters.verifiedOnly ? { isVerified: true } : {}),
    ...(filters.type && filters.type !== "ALL"
      ? { institutionType: filters.type }
      : {}),
    ...(filters.level && filters.level !== "ALL"
      ? { levels: { has: filters.level } }
      : {}),
    ...(district && district !== "ALL" ? { district } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { nameBn: { contains: q, mode: "insensitive" as const } },
            { eiin: { contains: q, mode: "insensitive" as const } },
            { location: { contains: q, mode: "insensitive" as const } },
            { district: { contains: q, mode: "insensitive" as const } },
            { upazila: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, schools] = await Promise.all([
    prisma.school.count({ where }),
    prisma.school.findMany({
      where,
      orderBy: [{ isVerified: "desc" }, { name: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        eiin: true,
        name: true,
        nameBn: true,
        institutionType: true,
        levels: true,
        division: true,
        district: true,
        upazila: true,
        location: true,
        logoUrl: true,
        establishedYear: true,
        isVerified: true,
        _count: {
          select: {
            students: { where: { status: "ACTIVE" } },
            staffProfiles: { where: { isActive: true } },
          },
        },
        historicalResults: {
          where: { isPublic: true },
          orderBy: [{ year: "desc" }],
          take: 1,
          select: {
            year: true,
            appearedCount: true,
            passedCount: true,
          },
        },
      },
    }),
  ]);

  const items: PublicSchoolCard[] = schools.map((s) => {
    const latest = s.historicalResults[0];
    const latestPassRate =
      latest && latest.appearedCount > 0
        ? Math.round((latest.passedCount / latest.appearedCount) * 1000) / 10
        : null;

    return {
      id: s.id,
      slug: s.slug,
      eiin: s.eiin,
      name: s.name,
      nameBn: s.nameBn,
      institutionType: s.institutionType,
      levels: s.levels,
      division: s.division,
      district: s.district,
      upazila: s.upazila,
      location: s.location,
      logoUrl: s.logoUrl,
      establishedYear: s.establishedYear,
      isVerified: s.isVerified,
      studentCount: s._count.students,
      teacherCount: s._count.staffProfiles,
      latestPassRate,
      latestResultYear: latest?.year ?? null,
    };
  });

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getPublicDirectoryDistricts(): Promise<string[]> {
  const rows = await prisma.school.findMany({
    where: { isActive: true, isPublicListed: true, district: { not: null } },
    distinct: ["district"],
    orderBy: { district: "asc" },
    select: { district: true },
  });

  const merged = new Set<string>(BANGLADESH_DISTRICTS);
  for (const r of rows) {
    if (r.district && r.district.trim()) {
      merged.add(r.district.trim());
    }
  }

  return Array.from(merged).sort((a, b) => a.localeCompare(b));
}

export async function getPublicSchoolBySlug(slug: string) {
  const school = await prisma.school.findFirst({
    where: { slug, isActive: true, isPublicListed: true },
    select: {
      id: true,
      slug: true,
      eiin: true,
      name: true,
      nameBn: true,
      institutionType: true,
      levels: true,
      division: true,
      district: true,
      upazila: true,
      location: true,
      address: true,
      phone: true,
      email: true,
      website: true,
      establishedYear: true,
      about: true,
      aboutBn: true,
      principalName: true,
      principalMessage: true,
      logoUrl: true,
      isVerified: true,
      verifiedAt: true,
      _count: {
        select: {
          students: { where: { status: "ACTIVE" } },
          staffProfiles: { where: { isActive: true } },
          classes: { where: { isActive: true } },
        },
      },
      classes: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          nameBn: true,
        },
      },
      historicalResults: {
        where: { isPublic: true },
        orderBy: [{ year: "desc" }, { examLabel: "asc" }, { className: "asc" }],
        select: {
          id: true,
          year: true,
          examLabel: true,
          className: true,
          appearedCount: true,
          passedCount: true,
          topGradeCount: true,
          averageGpa: true,
        },
      },
    },
  });

  if (!school) return null;

  // Aggregate pass-rate summary from PUBLISHED internal exams only (zero PII)
  const publishedMarks = await prisma.mark.groupBy({
    by: ["examId"],
    where: {
      schoolId: school.id,
      exam: { status: "PUBLISHED" },
    },
    _count: { _all: true },
    _avg: { gpa: true },
  });

  const publishedPassCounts = await prisma.mark.groupBy({
    by: ["examId"],
    where: {
      schoolId: school.id,
      exam: { status: "PUBLISHED" },
      gpa: { gt: 0 },
    },
    _count: { _all: true },
  });

  const examIds = publishedMarks.map((m) => m.examId);
  const exams = examIds.length
    ? await prisma.exam.findMany({
        where: { id: { in: examIds }, schoolId: school.id, status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        take: 6,
        select: {
          id: true,
          name: true,
          publishedAt: true,
          schoolClass: { select: { name: true } },
          session: { select: { name: true } },
        },
      })
    : [];

  const markMap = new Map(publishedMarks.map((m) => [m.examId, m]));
  const passMap = new Map(publishedPassCounts.map((m) => [m.examId, m._count._all]));

  const recentPublishedExams = exams.map((exam) => {
    const totalEntries = markMap.get(exam.id)?._count._all ?? 0;
    const passedEntries = passMap.get(exam.id) ?? 0;
    const failedEntries = Math.max(0, totalEntries - passedEntries);
    const avgGpa = markMap.get(exam.id)?._avg.gpa ?? null;
    return {
      id: exam.id,
      name: exam.name,
      sessionName: exam.session.name,
      className: exam.schoolClass.name,
      appearedCount: totalEntries,
      passedCount: passedEntries,
      failedCount: failedEntries,
      passRate:
        totalEntries > 0
          ? Math.round((passedEntries / totalEntries) * 1000) / 10
          : null,
      averageGpa: avgGpa !== null ? Math.round(avgGpa * 100) / 100 : null,
    };
  });

  // Auto-compute overall aggregate performance + Category Grade (A, B, C, D) — ZERO PII
  const histAppeared = school.historicalResults.reduce((s, r) => s + r.appearedCount, 0);
  const histPassed = school.historicalResults.reduce((s, r) => s + r.passedCount, 0);
  const liveAppeared = recentPublishedExams.reduce((s, e) => s + e.appearedCount, 0);
  const livePassed = recentPublishedExams.reduce((s, e) => s + e.passedCount, 0);

  const totalAppeared = histAppeared > 0 ? histAppeared : liveAppeared;
  const totalPassed = histAppeared > 0 ? histPassed : livePassed;
  const totalFailed = Math.max(0, totalAppeared - totalPassed);
  const overallPassRate =
    totalAppeared > 0 ? Math.round((totalPassed / totalAppeared) * 1000) / 10 : null;

  const gpaSamples: number[] = [];
  for (const r of school.historicalResults) {
    if (r.averageGpa !== null) gpaSamples.push(r.averageGpa);
  }
  if (gpaSamples.length === 0) {
    for (const e of recentPublishedExams) {
      if (e.averageGpa !== null) gpaSamples.push(e.averageGpa);
    }
  }
  const averageGpa =
    gpaSamples.length > 0
      ? Math.round((gpaSamples.reduce((a, b) => a + b, 0) / gpaSamples.length) * 100) / 100
      : null;

  let category: "A" | "B" | "C" | "D" | null = null;
  let categoryLabel = "Pending Data";
  if (overallPassRate !== null) {
    if (overallPassRate >= 90) {
      category = "A";
      categoryLabel = "Excellent";
    } else if (overallPassRate >= 75) {
      category = "B";
      categoryLabel = "Good";
    } else if (overallPassRate >= 55) {
      category = "C";
      categoryLabel = "Average";
    } else {
      category = "D";
      categoryLabel = "Needs Improvement";
    }
  }

  const chartData =
    school.historicalResults.length > 0
      ? [...school.historicalResults]
          .reverse()
          .slice(-6)
          .map((r) => ({
            label: r.className ? `${r.year} ${r.className}` : `${r.year} ${r.examLabel}`,
            passed: r.passedCount,
            failed: Math.max(0, r.appearedCount - r.passedCount),
            passRate:
              r.appearedCount > 0
                ? Math.round((r.passedCount / r.appearedCount) * 1000) / 10
                : 0,
          }))
      : [...recentPublishedExams]
          .reverse()
          .slice(-6)
          .map((e) => ({
            label: `${e.className} ${e.name}`,
            passed: e.passedCount,
            failed: e.failedCount,
            passRate: e.passRate ?? 0,
          }));

  const latestHistorical = school.historicalResults[0] ?? null;
  const latestPassRate =
    latestHistorical && latestHistorical.appearedCount > 0
      ? Math.round(
          (latestHistorical.passedCount / latestHistorical.appearedCount) * 1000
        ) / 10
      : recentPublishedExams[0]?.passRate ?? null;

  return {
    id: school.id,
    slug: school.slug,
    eiin: school.eiin,
    name: school.name,
    nameBn: school.nameBn,
    institutionType: school.institutionType,
    levels: school.levels,
    division: school.division,
    district: school.district,
    upazila: school.upazila,
    location: school.location,
    address: school.address,
    phone: school.phone,
    email: school.email,
    website: school.website,
    establishedYear: school.establishedYear,
    about: school.about,
    aboutBn: school.aboutBn,
    principalName: school.principalName,
    principalMessage: school.principalMessage,
    logoUrl: school.logoUrl,
    isVerified: school.isVerified,
    verifiedAt: school.verifiedAt?.toISOString() ?? null,
    stats: {
      students: school._count.students,
      teachers: school._count.staffProfiles,
      classes: school._count.classes,
      latestPassRate,
    },
    performanceSummary: {
      totalAppeared,
      totalPassed,
      totalFailed,
      overallPassRate,
      averageGpa,
      category,
      categoryLabel,
      chartData,
    },
    classes: school.classes,
    historicalResults: school.historicalResults.map((r) => ({
      ...r,
      passRate:
        r.appearedCount > 0
          ? Math.round((r.passedCount / r.appearedCount) * 1000) / 10
          : 0,
    })),
    recentPublishedExams,
  };
}
