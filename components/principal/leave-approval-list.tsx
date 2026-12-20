"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { updateLeaveStatusAction } from "@/modules/leaves/actions";

interface LeaveRow {
  id: string;
  studentName: string;
  guardianName: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: string;
}

export function LeaveApprovalList({ leaves }: { leaves: LeaveRow[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const act = async (leaveId: string, status: "APPROVED" | "REJECTED") => {
    setBusyId(leaveId);
    await updateLeaveStatusAction({ leaveId, status });
    setBusyId(null);
  };

  if (leaves.length === 0) {
    return (
      <div className="px-5 py-6 text-[13px] text-muted-foreground">
        No leave requests submitted yet
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {leaves.map((l) => (
        <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13px]">
          <div>
            <div className="font-medium text-foreground">
              {l.studentName} <span className="font-normal text-muted-foreground">· {l.guardianName}</span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
              {l.fromDate} → {l.toDate}
            </div>
            <div className="mt-1 text-[12px] text-muted-foreground">{l.reason}</div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge label={l.status.charAt(0) + l.status.slice(1).toLowerCase()} />
            {l.status === "PENDING" && (
              <>
                <Button size="sm" disabled={busyId === l.id} onClick={() => act(l.id, "APPROVED")}>
                  Approve
                </Button>
                <Button size="sm" variant="outline" disabled={busyId === l.id} onClick={() => act(l.id, "REJECTED")}>
                  Reject
                </Button>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
