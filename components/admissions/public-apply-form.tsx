"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Loader2 } from "lucide-react";
import { submitAdmissionApplicationAction } from "@/modules/admissions/actions";
import { toast } from "@/components/shared/toast-provider";
import { DrawCheckmark } from "@/components/shared/gsap-effects";

interface CycleOption {
  id: string;
  title: string;
  seatLimit: number;
  feePaisa: number;
  opensAt: string;
  closesAt: string;
  requirements: string | null;
  schoolClass: { name: string };
  session: { name: string };
  applicationCount: number;
}

export function PublicApplyForm({
  schoolSlug,
  schoolName,
  cycles,
  defaultCycleId,
}: {
  schoolSlug: string;
  schoolName: string;
  cycles: CycleOption[];
  defaultCycleId?: string;
}) {
  const [cycleId, setCycleId] = useState(defaultCycleId ?? cycles[0]?.id ?? "");
  const [studentName, setStudentName] = useState("");
  const [studentNameBn, setStudentNameBn] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER" | "">("");
  const [previousSchool, setPreviousSchool] = useState("");
  const [previousResult, setPreviousResult] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState<{
    trackingCode: string;
    cycleTitle: string;
  } | null>(null);

  const selectedCycle = cycles.find((c) => c.id === cycleId);

  const inputClass =
    "h-10 w-full rounded-xl border border-border bg-background px-3 text-[13.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cycleId) {
      toast.error("Please select an admission cycle.");
      return;
    }

    setBusy(true);
    const res = await submitAdmissionApplicationAction({
      cycleId,
      studentName,
      studentNameBn,
      dateOfBirth,
      gender: gender || undefined,
      previousSchool,
      previousResult,
      guardianName,
      guardianPhone,
      guardianEmail,
    });
    setBusy(false);

    if (!res.ok || !res.trackingCode) {
      toast.error(res.error ?? "Failed to submit application");
      return;
    }

    toast.success("Application submitted successfully!");
    setSubmitted({
      trackingCode: res.trackingCode,
      cycleTitle: res.cycleTitle ?? selectedCycle?.title ?? "",
    });
  };

  const handleCopy = async () => {
    if (!submitted) return;
    await navigator.clipboard.writeText(submitted.trackingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (submitted) {
    return (
      <div className="rounded-3xl border border-[#16B88D]/40 bg-card p-8 text-center shadow-[0_16px_40px_-24px_rgba(22,184,141,0.35)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6F8F3] dark:bg-[#16B88D]/20">
          <DrawCheckmark size={38} className="text-[#16B88D]" />
        </div>
        <h2 className="mt-4 text-[24px] font-extrabold text-foreground">
          Application Submitted
        </h2>
        <p className="mx-auto mt-2 max-w-md text-[14px] text-muted-foreground">
          Your application for <strong>{submitted.cycleTitle}</strong> at{" "}
          <strong>{schoolName}</strong> has been received. Save your tracking code below to check
          its status.
        </p>

        <div className="mx-auto mt-6 flex max-w-sm items-center justify-between gap-2 rounded-2xl border border-border bg-background px-4 py-3">
          <span className="font-mono text-[18px] font-bold tracking-wide text-foreground">
            {submitted.trackingCode}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[12px] font-semibold text-foreground hover:border-primary/40"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#16B88D]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/admissions/track?code=${encodeURIComponent(submitted.trackingCode)}`}
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#16B88D] px-6 text-[13px] font-semibold text-white hover:bg-[#12a17b]"
          >
            Track Application Status
          </Link>
          <Link
            href={`/schools/${schoolSlug}`}
            className="inline-flex h-10 items-center justify-center rounded-full border border-border px-5 text-[13px] font-semibold text-foreground hover:bg-muted"
          >
            Back to Institution
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-3xl border border-border bg-card p-6 sm:p-8"
    >
      {/* Cycle selection */}
      <div className="space-y-2">
        <label className="text-[12.5px] font-semibold text-foreground">
          Select Admission Cycle
        </label>
        <select
          required
          value={cycleId}
          onChange={(e) => setCycleId(e.target.value)}
          className={inputClass}
        >
          {cycles.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} — {c.schoolClass.name} ({c.session.name})
            </option>
          ))}
        </select>

        {selectedCycle && (
          <div className="mt-2 rounded-2xl border border-border bg-background p-4 text-[12.5px] text-muted-foreground">
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              <span>
                <strong className="text-foreground">Seats:</strong> {selectedCycle.seatLimit}
              </span>
              <span>
                <strong className="text-foreground">Fee:</strong>{" "}
                {selectedCycle.feePaisa > 0
                  ? `৳${(selectedCycle.feePaisa / 100).toLocaleString("en-BD")}`
                  : "Free"}
              </span>
              <span>
                <strong className="text-foreground">Deadline:</strong>{" "}
                {selectedCycle.closesAt.slice(0, 10)}
              </span>
            </div>
            {selectedCycle.requirements && (
              <p className="mt-2 border-t border-border pt-2">{selectedCycle.requirements}</p>
            )}
          </div>
        )}
      </div>

      {/* Applicant details */}
      <div className="space-y-4 border-t border-border pt-5">
        <h3 className="text-[15px] font-bold text-foreground">Applicant Details</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Student Full Name (English) *
            </label>
            <input
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g. Ayesha Rahman"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Student Name (Bengali)
            </label>
            <input
              value={studentNameBn}
              onChange={(e) => setStudentNameBn(e.target.value)}
              placeholder="ঐচ্ছিক"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Date of Birth</label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE" | "OTHER" | "")}
              className={inputClass}
            >
              <option value="">Select</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Previous Institution
            </label>
            <input
              value={previousSchool}
              onChange={(e) => setPreviousSchool(e.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Previous Result / Grade
            </label>
            <input
              value={previousResult}
              onChange={(e) => setPreviousResult(e.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Guardian details */}
      <div className="space-y-4 border-t border-border pt-5">
        <h3 className="text-[15px] font-bold text-foreground">Guardian Contact</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Guardian Name *
            </label>
            <input
              required
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder="Full name"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Guardian Phone *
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
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Guardian Email
            </label>
            <input
              type="email"
              value={guardianEmail}
              onChange={(e) => setGuardianEmail(e.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-[12px] text-muted-foreground">
          You will receive a unique tracking code after submission to monitor status.
        </p>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#FF6B35] px-7 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#e55a27] disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Application
        </button>
      </div>
    </form>
  );
}
