import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { PublicProfileForm } from "@/components/principal/public-profile-form";

export const dynamic = "force-dynamic";

export default async function PrincipalPublicProfilePage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);

  const [school, historicalResults] = await Promise.all([
    prisma.school.findUniqueOrThrow({
      where: { id: actor.schoolId },
      select: {
        slug: true,
        name: true,
        eiin: true,
        institutionType: true,
        levels: true,
        division: true,
        district: true,
        upazila: true,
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
        isPublicListed: true,
        isVerified: true,
      },
    }),
    prisma.historicalResultSummary.findMany({
      where: { schoolId: actor.schoolId },
      orderBy: [{ year: "desc" }, { examLabel: "asc" }],
      select: {
        id: true,
        year: true,
        examLabel: true,
        className: true,
        appearedCount: true,
        passedCount: true,
        topGradeCount: true,
        averageGpa: true,
        isPublic: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Public Profile &amp; Results
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Manage how {school.name} appears in the public directory and publish aggregate result
          summaries.
        </p>
      </div>

      <PublicProfileForm school={school} historicalResults={historicalResults} />
    </div>
  );
}
