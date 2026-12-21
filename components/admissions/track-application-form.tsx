"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Search } from "lucide-react";
import { trackAdmissionApplicationAction } from "@/modules/admissions/actions";
import { toast } from "@/components/shared/toast-provider";

const STATUS_BADGE: Record<string, string> = {
  SUBMITTED: "bg-muted text-foreground",
  UNDER_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  SHORTLISTED: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  APPROVED: "bg-[#E6F8F3] text-[#0F8D6C] dark:bg-[#16B88D]/20 dark:text-[#30E3CA]",
  REJECTED: "bg-destructive/15 text-destructive",
  ENROLLED: "bg-[#16B88D] text-white",
};

interface TrackedApplication {
  trackingCode: string;
  studentName: string;
  status: string;
  reviewNote: string | null;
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
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#121518] px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1f2429] dark:bg-primary dark:text-primary-foreground sm:w-auto"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Check Status
        </button>
      </form>

      {result && (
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
                  className="font-semibold text-foreground hover:text-[#FF6B35]"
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

          <div className="mt-4 grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-3">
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

          {result.reviewNote && (
            <div className="mt-5 rounded-2xl border border-border bg-background p-4 text-[13px]">
              <div className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Institution Note
              </div>
              <p className="mt-1 text-foreground">{result.reviewNote}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
