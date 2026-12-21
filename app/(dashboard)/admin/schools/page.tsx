import { prisma } from "@/lib/db/prisma";
import { requirePageRole } from "@/lib/auth/session";
import { PrincipalCredentialsCard } from "@/components/admin/principal-credentials-card";
import { DirectoryStatusTable } from "@/components/admin/directory-status-table";

export const dynamic = "force-dynamic";

export default async function AdminSchoolsPage() {
  await requirePageRole(["ADMIN"], { notFoundOnForbidden: true });

  const [schoolCount, schools, principals] = await Promise.all([
    prisma.school.count(),
    prisma.school.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        code: true,
        eiin: true,
        location: true,
        isPublicListed: true,
        isVerified: true,
      },
    }),
    prisma.user.findMany({
      where: { role: "PRINCIPAL" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
        school: {
          select: {
            id: true,
            name: true,
            code: true,
            eiin: true,
            location: true,
          },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-foreground">
            Schools &amp; Principals
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Register schools by EIIN and location, and issue one-time Principal credentials.
          </p>
        </div>
        <span className="font-mono text-[12px] text-muted-foreground">
          {schoolCount} total schools
        </span>
      </div>

      <PrincipalCredentialsCard
        principals={principals.map((p) => ({
          id: p.id,
          schoolId: p.school?.id ?? null,
          name: p.name,
          email: p.email,
          schoolName: p.school?.name ?? "Unassigned School",
          eiin: p.school?.eiin ?? p.school?.code ?? "—",
          location: p.school?.location ?? "—",
          isActive: p.isActive,
          mustChangePassword: p.mustChangePassword,
          createdAt: p.createdAt.toISOString().slice(0, 10),
        }))}
      />

      <DirectoryStatusTable
        schools={schools.map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          eiin: s.eiin ?? s.code,
          location: s.location ?? "—",
          isPublicListed: s.isPublicListed,
          isVerified: s.isVerified,
        }))}
      />
    </div>
  );
}
