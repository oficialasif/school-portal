"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  PartyPopper,
  Search,
} from "lucide-react";
import { trackAdmissionApplicationAction } from "@/modules/admissions/actions";
import { toast } from "@/components/shared/toast-provider";
import { cn } from "@/lib/utils";

const STATUS_BADGE: Record<string, string> = {
  SUBMITTED: "bg-muted text-foreground",
  UNDER_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  SHORTLISTED: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  APPROVED: "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]",
  REJECTED: "bg-destructive/15 text-destructive",
  ENROLLED: "bg-[#214A1E] text-[#E8EFE4]",
};

const STEPS = [
  { key: "SUBMITTED", label: "Submitted" },
  { key: "UNDER_REVIEW", label: "Under Review" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "APPROVED", label: "Approved" },
  { key: "ENROLLED", label: "Enrolled" },
];

interface TrackedApplication {
  trackingCode: string;
  studentName: string;
  status: string;
  reviewNote: string | null;
  documentUrl: string | null;
  requirements: string | null;
  feePaid: boolean;
  submittedAt: string;
  reviewedAt: string | null;
  schoolName: string;
  schoolSlug: string;
  eiin: string | null;
  cycleTitle: string;
  className: string;
  sessionName: string;
  feePaisa: number;
}

export function TrackApplicationForm({ initialCode = "" }: { initialCode?: string }) {
  const [trackingCode, setTrackingCode] = useState(initialCode);
  const [guardianPhone, setGuardianPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TrackedApplication | null>(null);

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    const res = await trackAdmissionApplicationAction({ trackingCode, guardianPhone });
    setBusy(false);

    if (!res.ok || !res.application) {
      toast.error(res.error ?? "Application not found");
      return;
    }

    setResult(res.application);
  };

  const activeStepIdx = result
    ? STEPS.findIndex((s) => s.key === result.status)
    : -1;
  const isApprovedOrEnrolled =
    result?.status === "APPROVED" || result?.status === "ENROLLED";

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-3xl border border-border bg-card p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-muted-foreground">
              Tracking Code *
            </label>
            <input
              required
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="ADM-2026-XXXXXX"
              className={`${inputClass} font-mono uppercase`}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-muted-foreground">
              Guardian Phone Number *
            </label>
            <input
              required
              type="tel"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className={inputClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#214A1E] px-6 text-[13.5px] font-bold text-[#E8EFE4] transition-colors hover:bg-[#335C30] sm:w-auto"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Check Status
        </button>
      </form>

      {result && (
        <div className="space-y-5">
          {/* Congratulations SMS / Banner when admission is approved or enrolled */}
          {isApprovedOrEnrolled && (
            <div className="flex flex-col gap-3 rounded-3xl bg-[#214A1E] p-6 text-[#E8EFE4] sm:flex-row sm:items-center sm:p-7">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#90B96D] text-[#152414]">
                <PartyPopper className="h-6 w-6" strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-[20px] font-extrabold text-white">
                  Congratulations, {result.studentName}!
                </h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#E8EFE4]/85">
                  {result.status === "ENROLLED"
                    ? `Your admission at ${result.schoolName} (${result.className}) is complete. Welcome to the institution!`
                    : `Your application (${result.trackingCode}) for ${result.className} at ${result.schoolName} has been approved. Please follow the institution note below to complete enrollment.`}
                </p>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <span className="font-mono text-[12px] font-semibold text-muted-foreground">
                  {result.trackingCode}
                </span>
                <h2 className="mt-1 text-[22px] font-extrabold text-foreground">
                  {result.studentName}
                </h2>
                <p className="text-[13.5px] text-muted-foreground">
                  <Link
                    href={`/schools/${result.schoolSlug}`}
                    className="font-semibold text-foreground hover:text-[#214A1E]"
                  >
                    {result.schoolName}
                  </Link>{" "}
                  · {result.className} ({result.sessionName})
                </p>
              </div>
              <span
                className={`rounded-full px-3.5 py-1 text-[12px] font-bold ${
                  STATUS_BADGE[result.status] ?? "bg-muted text-foreground"
                }`}
              >
                {result.status.replace("_", " ")}
              </span>
            </div>

            {/* Visual Status Stepper */}
            {result.status !== "REJECTED" && (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {STEPS.map((step, idx) => {
                  const done = activeStepIdx >= idx;
                  return (
                    <div
                      key={step.key}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold",
                        done
                          ? "border-[#214A1E]/25 bg-[#E8EFE4] text-[#214A1E]"
                          : "border-border bg-background text-muted-foreground"
                      )}
                    >
                      <CheckCircle2
                        className={cn(
                          "h-4 w-4 shrink-0",
                          done ? "text-[#214A1E]" : "text-muted-foreground/40"
                        )}
                      />
                      <span className="truncate">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-3">
              <div>
                <div className="text-muted-foreground">Admission Cycle</div>
                <div className="mt-0.5 font-semibold text-foreground">{result.cycleTitle}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Submitted On</div>
                <div className="mt-0.5 font-mono font-semibold text-foreground">
                  {result.submittedAt}
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">Application Fee</div>
                <div className="mt-0.5 font-semibold text-foreground">
                  {result.feePaisa > 0
                    ? `৳${(result.feePaisa / 100).toLocaleString("en-BD")} (${
                        result.feePaid ? "Paid" : "Pending"
                      })`
                    : "Free"}
                </div>
              </div>
            </div>

            {/* Submitted Document & Required Documents */}
            {(result.documentUrl || result.requirements) && (
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2">
                {result.requirements && (
                  <div className="rounded-2xl border border-border bg-background p-4 text-[13px]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Required Documents / Notes
                    </div>
                    <p className="mt-1.5 text-foreground">{result.requirements}</p>
                  </div>
                )}
                {result.documentUrl && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4 text-[13px]">
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-[#214A1E]" />
                      <span className="font-semibold text-foreground">Submitted Document</span>
                    </div>
                    <a
                      href={result.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#214A1E] hover:underline"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {result.reviewNote && (
              <div className="mt-5 rounded-2xl border border-border bg-background p-4 text-[13px]">
                <div className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Institution Note
                </div>
                <p className="mt-1 text-foreground">{result.reviewNote}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
