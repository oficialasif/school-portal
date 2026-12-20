"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, Link2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import { submitHomeworkAction } from "@/modules/timetable/actions";

export interface StudentHomeworkItem {
  id: string;
  title: string;
  subject: string;
  instructions: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  dueDate: string;
  submittedAnswer: string | null;
  submittedLink: string | null;
  submittedAt: string | null;
}

export function HomeworkSubmitList({ items }: { items: StudentHomeworkItem[] }) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [driveLink, setDriveLink] = useState("");
  const [busy, setBusy] = useState(false);

  if (items.length === 0) {
    return (
      <div className="px-5 py-6 text-[13px] text-muted-foreground">
        No homework published yet
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {items.map((h) => {
        const isOpen = openId === h.id;
        return (
          <li key={h.id} className="px-5 py-4 space-y-2.5 text-[13px]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-medium text-foreground">{h.title}</div>
                <div className="text-[12px] text-muted-foreground">
                  {h.subject} · Due {h.dueDate}
                </div>
                {h.instructions && (
                  <p className="mt-1 whitespace-pre-wrap text-[12px] text-muted-foreground">
                    {h.instructions}
                  </p>
                )}
                {h.attachmentUrl && (
                  <a
                    href={h.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {h.attachmentName || "Open teacher attachment"}
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2">
                {h.submittedAt && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                    <Check className="h-3 w-3 text-[#16B88D]" />
                    Submitted
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (isOpen) {
                      setOpenId(null);
                    } else {
                      setOpenId(h.id);
                      setAnswerText(h.submittedAnswer ?? "");
                      setDriveLink(h.submittedLink ?? "");
                    }
                  }}
                >
                  {isOpen ? "Close" : h.submittedAt ? "Update" : "Submit"}
                </Button>
              </div>
            </div>

            {isOpen && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const res = await submitHomeworkAction({
                    homeworkId: h.id,
                    answerText,
                    attachmentUrl: driveLink,
                    attachmentName: driveLink ? "Student Drive link" : undefined,
                  });
                  setBusy(false);
                  if (!res.ok) {
                    toast.error(res.error ?? "Submission failed");
                    return;
                  }
                  toast.success("Homework submitted & teacher notified");
                  setOpenId(null);
                  router.refresh();
                }}
                className="space-y-2 rounded-xl border border-border bg-muted/35 p-3"
              >
                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  rows={3}
                  placeholder="Write plain text answer here..."
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                />
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={driveLink}
                    onChange={(e) => setDriveLink(e.target.value)}
                    placeholder="Or paste Google Drive / cloud share link (https://...)"
                    className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </div>
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Submit assignment
                </Button>
              </form>
            )}
          </li>
        );
      })}
    </ul>
  );
}
