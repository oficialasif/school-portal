"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { createLeaveRequestAction } from "@/modules/leaves/actions";

export function LeaveRequestWorkspace({
  guardianId,
  students,
  requests,
  defaultDate,
}: {
  guardianId: string;
  students: { id: string; name: string }[];
  requests: {
    id: string;
    studentName: string;
    fromDate: string;
    toDate: string;
    reason: string;
    status: string;
  }[];
  defaultDate: string;
}) {
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [fromDate, setFromDate] = useState(defaultDate);
  const [toDate, setToDate] = useState(defaultDate);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  if (!students.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
        No verified linked students found yet
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-[14px] font-medium text-foreground">Submit leave request</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMsg(null);
            const res = await createLeaveRequestAction({
              guardianId,
              studentId,
              fromDate,
              toDate,
              reason,
            });
            setBusy(false);
            if (res.ok) {
              setReason("");
              setMsg("Leave request submitted");
            } else {
              setMsg(res.error ?? "Failed");
            }
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputClass}>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required className={`${inputClass} font-mono`} />
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} required className={`${inputClass} font-mono`} />
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" required className={`${inputClass} sm:col-span-2`} />
          <Button type="submit" disabled={busy} className="h-9">Submit</Button>
        </form>
        {msg && <div className="text-[13px] text-primary">{msg}</div>}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Request history</h2>
        </div>
        {requests.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">No requests yet</div>
        ) : (
          <ul className="divide-y divide-border">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                <div>
                  <div className="font-medium text-foreground">{r.studentName}</div>
                  <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {r.fromDate} → {r.toDate}
                  </div>
                  <div className="text-[12px] text-muted-foreground">{r.reason}</div>
                </div>
                <StatusBadge label={r.status.charAt(0) + r.status.slice(1).toLowerCase()} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
