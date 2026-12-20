import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { LeaveApprovalList } from "@/components/principal/leave-approval-list";

export const dynamic = "force-dynamic";

export default async function PrincipalAuditPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);
  const school = await prisma.school.findUnique({ where: { id: actor.schoolId } });
  if (!school) return null;

  const [logs, leaves] = await Promise.all([
    prisma.auditLog.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.leaveRequest.findMany({
      where: { schoolId: school.id },
      orderBy: { createdAt: "desc" },
      include: { student: true, guardian: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Activity & leaves
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          {school.name}
        </span>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Leave requests</h2>
        </div>
        <LeaveApprovalList
          leaves={leaves.map((l) => ({
            id: l.id,
            studentName: l.student.fullName,
            guardianName: l.guardian.fullName,
            fromDate: l.fromDate.toISOString().slice(0, 10),
            toDate: l.toDate.toISOString().slice(0, 10),
            reason: l.reason,
            status: l.status,
          }))}
        />
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">School audit log</h2>
          <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
            {logs.length}
          </span>
        </div>
        {logs.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">
            No school activity recorded yet
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-4 px-5 py-3 text-[13px]">
                <div>
                  <span className="font-mono text-[12px] font-medium text-foreground">{log.action}</span>
                  <span className="ml-2 font-mono text-[11px] text-muted-foreground">{log.entityType}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {log.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
