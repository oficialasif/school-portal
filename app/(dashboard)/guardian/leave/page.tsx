import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { getSchoolTodayDate } from "@/lib/utils/date";
import { LeaveRequestWorkspace } from "@/components/guardian/leave-request-workspace";

export const dynamic = "force-dynamic";

export default async function GuardianLeavePage() {
  const actor = await requireSchoolPageRole(["GUARDIAN"]);
  const guardian = await prisma.guardian.findFirst({
    where: { schoolId: actor.schoolId, userId: actor.userId },
    include: {
      studentLinks: {
        where: { isVerified: true },
        include: { student: true },
      },
      leaveRequests: {
        orderBy: { createdAt: "desc" },
        include: { student: true },
      },
    },
  });

  if (!guardian) {
    return (
      <div className="space-y-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">Leave request</h1>
        <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
          No guardian record found yet. Admit a student from the Principal portal first.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[26px] font-medium tracking-tight text-foreground">
        Leave request
      </h1>
      <LeaveRequestWorkspace
        guardianId={guardian.id}
        defaultDate={getSchoolTodayDate()}
        students={guardian.studentLinks.map((l) => ({
          id: l.student.id,
          name: l.student.fullName,
        }))}
        requests={guardian.leaveRequests.map((r) => ({
          id: r.id,
          studentName: r.student.fullName,
          fromDate: r.fromDate.toISOString().slice(0, 10),
          toDate: r.toDate.toISOString().slice(0, 10),
          reason: r.reason,
          status: r.status,
        }))}
      />
    </div>
  );
}
