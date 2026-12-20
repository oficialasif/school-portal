import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { CredentialsWorkspace } from "@/components/principal/credentials-workspace";

export const dynamic = "force-dynamic";

export default async function PrincipalCredentialsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const users = await prisma.user.findMany({
    where: { schoolId: actor.schoolId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Credentials
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          Issued by Principal · No self-signup
        </span>
      </div>

      <CredentialsWorkspace
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          createdAt: u.createdAt.toISOString().slice(0, 10),
        }))}
      />
    </div>
  );
}
