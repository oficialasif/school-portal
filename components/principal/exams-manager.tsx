"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  createExamAction,
  deleteExamAction,
  returnExamToDraftAction,
  updateExamStatusAction,
} from "@/modules/exams/actions";

interface ExamRow {
  id: string;
  name: string;
  className: string;
  status: string;
  marksCount: number;
}

export function ExamsManager({
  classes,
  exams,
}: {
  classes: { id: string; name: string }[];
  exams: ExamRow[];
}) {
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-[14px] font-medium text-foreground">Create examination</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const res = await createExamAction({ classId, name });
            setBusy(false);
            if (res.ok) {
              setName("");
              setMsg("Exam created");
            } else {
              setMsg(res.error ?? "Failed");
            }
          }}
          className="flex flex-wrap gap-2.5"
        >
          <select value={classId} onChange={(e) => setClassId(e.target.value)} required className={`${inputClass} w-40`}>
            <option value="">Class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Annual 2026" required className={`${inputClass} flex-1 min-w-[200px]`} />
          <Button type="submit" disabled={busy || !classes.length} className="h-9">Create</Button>
        </form>
        {msg && <div className="text-[13px] text-primary">{msg}</div>}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Review & approval queue</h2>
        </div>
        {exams.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">No exams created yet</div>
        ) : (
          <div className="overflow-x-auto scroll-contain">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-[12px] text-muted-foreground">
                <th className="px-5 py-2.5 font-normal">Exam</th>
                <th className="px-5 py-2.5 font-normal">Class</th>
                <th className="px-5 py-2.5 text-right font-normal">Marks</th>
                <th className="px-5 py-2.5 font-normal">Status</th>
                <th className="px-5 py-2.5 text-right font-normal">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {exams.map((ex) => (
                <tr key={ex.id}>
                  <td className="px-5 py-3 font-medium text-foreground">{ex.name}</td>
                  <td className="px-5 py-3 text-muted-foreground">{ex.className}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">{ex.marksCount}</td>
                  <td className="px-5 py-3">
                    <StatusBadge label={ex.status.charAt(0) + ex.status.slice(1).toLowerCase()} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {ex.status !== "PUBLISHED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            await updateExamStatusAction({
                              examId: ex.id,
                              status: ex.status === "APPROVED" ? "PUBLISHED" : "APPROVED",
                            });
                            setBusy(false);
                          }}
                        >
                          {ex.status === "APPROVED" ? "Publish" : "Approve"}
                        </Button>
                      )}
                      {ex.status !== "DRAFT" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            await returnExamToDraftAction({ examId: ex.id });
                            setBusy(false);
                          }}
                        >
                          Return
                        </Button>
                      )}
                      {ex.status === "DRAFT" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            const res = await deleteExamAction(ex.id);
                            setBusy(false);
                            if (!res.ok) setMsg(res.error ?? "Failed");
                          }}
                          className="ml-1 text-[11px] text-muted-foreground hover:text-destructive"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </section>
    </div>
  );
}
