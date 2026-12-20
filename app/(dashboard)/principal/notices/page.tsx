import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { NoticesManager } from "@/components/principal/notices-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalNoticesPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const notices = await prisma.notice.findMany({
    where: { schoolId: actor.schoolId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-[26px] font-medium tracking-tight text-foreground">Notices</h1>
      <NoticesManager
        notices={notices.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          audience: n.audience,
          createdAt: n.createdAt.toISOString().slice(0, 10),
        }))}
      />
    </div>
  );
}
