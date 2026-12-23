"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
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

function useFeedbackMap() {
  const [states, setStates] = useState<Record<string, ButtonFeedbackState>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const set = (key: string, next: ButtonFeedbackState, resetMs?: number) => {
    if (timers.current[key]) clearTimeout(timers.current[key]);
    setStates((prev) => ({ ...prev, [key]: next }));
    if (resetMs) {
      timers.current[key] = setTimeout(() => {
        setStates((prev) => ({ ...prev, [key]: "idle" }));
      }, resetMs);
    }
  };
  return { get: (key: string): ButtonFeedbackState => states[key] ?? "idle", set };
}

export function ExamsManager({
  classes,
  exams,
}: {
  classes: { id: string; name: string }[];
  exams: ExamRow[];
}) {
  const router = useRouter();
  const feedback = useFeedbackMap();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [name, setName] = useState("");

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Create examination</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              feedback.set("create-exam", "loading");
              const res = await createExamAction({ classId, name });
              if (!res.ok) {
                feedback.set("create-exam", "error", 2000);
                return;
              }
              setName("");
              feedback.set("create-exam", "added", 2200);
              router.refresh();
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
            <FeedbackButton
              type="submit"
              disabled={!classes.length}
              state={feedback.get("create-exam")}
              idleLabel="Create"
              loadingLabel="Creating..."
              addedLabel="Added"
              icon={<Plus className="h-3.5 w-3.5" />}
            />
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-foreground">Review &amp; approval queue</h2>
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
                            <FeedbackButton
                              size="sm"
                              variant="outline"
                              state={feedback.get(`status-${ex.id}`)}
                              idleLabel={ex.status === "APPROVED" ? "Publish" : "Approve"}
                              loadingLabel="..."
                              addedLabel={ex.status === "APPROVED" ? "Published" : "Approved"}
                              onClick={async () => {
                                feedback.set(`status-${ex.id}`, "loading");
                                const res = await updateExamStatusAction({
                                  examId: ex.id,
                                  status: ex.status === "APPROVED" ? "PUBLISHED" : "APPROVED",
                                });
                                feedback.set(`status-${ex.id}`, res.ok ? "added" : "error", 1800);
                                if (res.ok) router.refresh();
                              }}
                            />
                          )}
                          {ex.status !== "DRAFT" && (
                            <FeedbackButton
                              size="sm"
                              variant="outline"
                              celebrate={false}
                              state={feedback.get(`ret-${ex.id}`)}
                              idleLabel="Return"
                              loadingLabel="..."
                              addedLabel="Returned"
                              onClick={async () => {
                                feedback.set(`ret-${ex.id}`, "loading");
                                const res = await returnExamToDraftAction({ examId: ex.id });
                                feedback.set(`ret-${ex.id}`, res.ok ? "added" : "error", 1600);
                                if (res.ok) router.refresh();
                              }}
                            />
                          )}
                          {ex.status === "DRAFT" && (
                            <FeedbackButton
                              size="sm"
                              variant="outline"
                              celebrate={false}
                              className="h-7 px-2"
                              state={feedback.get(`del-${ex.id}`)}
                              idleLabel={<Trash2 className="h-3 w-3" />}
                              loadingLabel="..."
                              addedLabel="Done"
                              onClick={async () => {
                                feedback.set(`del-${ex.id}`, "loading");
                                const res = await deleteExamAction(ex.id);
                                feedback.set(`del-${ex.id}`, res.ok ? "added" : "error", 1500);
                                if (res.ok) router.refresh();
                              }}
                            />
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
    </MotionConfig>
  );
}
