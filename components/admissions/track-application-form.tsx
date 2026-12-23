"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Loader2,
  PartyPopper,
  Search,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  submitAdmissionPaymentAction,
  trackAdmissionApplicationAction,
} from "@/modules/admissions/actions";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { toast } from "@/components/shared/toast-provider";
import { cn } from "@/lib/utils";

const STATUS_META: Record<
  string,
  {
    badge: string;
    label: string;
    headline: string;
    description: string;
  }
> = {
  SUBMITTED: {
    badge: "bg-muted text-foreground",
    label: "Submitted",
    headline: "Application Received",
    description:
      "We have received your application. The school office will begin reviewing it shortly.",
  },
  UNDER_REVIEW: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    label: "Under Review",
    headline: "Being Reviewed",
    description:
      "The admission committee is checking your details, documents, and fee payment.",
  },
  SHORTLISTED: {
    badge: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
    label: "Shortlisted",
    headline: "You're Shortlisted!",
    description:
      "Great news! Your application passed initial review and is shortlisted for approval.",
  },
  APPROVED: {
    badge: "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]",
    label: "Approved",
    headline: "Admission Approved",
    description:
      "Congratulations! Follow the institution note below to complete your enrollment.",
  },
  ENROLLED: {
    badge: "bg-[#214A1E] text-[#E8EFE4]",
    label: "Enrolled",
    headline: "Enrollment Complete",
    description:
      "Welcome to the institution! Your admission and student enrollment are finalized.",
  },
  REJECTED: {
    badge: "bg-destructive/15 text-destructive",
    label: "Not Approved",
    headline: "Application Not Approved",
    description:
      "Unfortunately this application was not approved. Please check the note below or contact the school office.",
  },
};

const STEPS = [
  { key: "SUBMITTED", label: "Submitted", hint: "Form received" },
  { key: "UNDER_REVIEW", label: "Reviewing", hint: "Checking info" },
  { key: "SHORTLISTED", label: "Shortlisted", hint: "Passed check" },
  { key: "APPROVED", label: "Approved", hint: "Ready to join" },
  { key: "ENROLLED", label: "Enrolled", hint: "All complete" },
];

const PAYMENT_METHODS: {
  id: "bkash" | "nagad" | "sslcommerz";
  label: string;
  badgeClass: string;
  placeholder: string;
}[] = [
  {
    id: "bkash",
    label: "bKash",
    badgeClass: "bg-[#E2136E] text-white",
    placeholder: "e.g. BKX9A2C4D1",
  },
  {
    id: "nagad",
    label: "Nagad",
    badgeClass: "bg-[#F6921E] text-white",
    placeholder: "e.g. 72A9X4B1",
  },
  {
    id: "sslcommerz",
    label: "Card / Bank",
    badgeClass: "bg-[#1D4ED8] text-white",
    placeholder: "e.g. SSL2026ABC12",
  },
];

interface PaymentInfo {
  id: string;
  provider: string;
  gatewayRef: string;
  amountPaisa: number;
  status: string;
  verifiedAt: string | null;
  submittedAt: string;
}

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
  payment: PaymentInfo | null;
}

const GUIDE_STEPS = [
  {
    number: "01",
    title: "Enter Tracking Code",
    desc: "Use the code shown after submitting (e.g. ADM-2026-XXXXXX) and guardian phone.",
    icon: Search,
  },
  {
    number: "02",
    title: "Check Fee & Payment",
    desc: "See if your fee is verified or pay directly using bKash, Nagad, or Card / Bank.",
    icon: Wallet,
  },
  {
    number: "03",
    title: "Follow Live Status",
    desc: "Track each step from Submitted → Reviewing → Shortlisted → Approved → Enrolled.",
    icon: CheckCircle2,
  },
];

export function TrackApplicationForm({ initialCode = "" }: { initialCode?: string }) {
  const [trackingCode, setTrackingCode] = useState(initialCode);
  const [guardianPhone, setGuardianPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TrackedApplication | null>(null);
  const [copied, setCopied] = useState(false);

  // Inline payment form state
  const [payProvider, setPayProvider] = useState<"bkash" | "nagad" | "sslcommerz">("bkash");
  const [payRef, setPayRef] = useState("");
  const [payState, setPayState] = useState<ButtonFeedbackState>("idle");

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-background px-3.5 text-[13.5px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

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

  const handleCopyCode = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.trackingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;
    setPayState("loading");
    const res = await submitAdmissionPaymentAction({
      trackingCode: result.trackingCode,
      guardianPhone,
      provider: payProvider,
      transactionRef: payRef,
    });
    if (!res.ok || !res.payment) {
      setPayState("error");
      toast.error(res.error ?? "Failed to submit payment");
      setTimeout(() => setPayState("idle"), 2200);
      return;
    }
    setPayState("added");
    setResult((prev) => (prev ? { ...prev, payment: res.payment } : prev));
    setPayRef("");
    setTimeout(() => setPayState("idle"), 2200);
  };

  const activeStepIdx = result
    ? STEPS.findIndex((s) => s.key === result.status)
    : -1;
  const progressPercent =
    activeStepIdx <= 0 ? 0 : (activeStepIdx / (STEPS.length - 1)) * 100;
  const isApprovedOrEnrolled =
    result?.status === "APPROVED" || result?.status === "ENROLLED";
  const statusMeta = result
    ? STATUS_META[result.status] ?? {
        badge: "bg-muted text-foreground",
        label: result.status,
        headline: result.status,
        description: "",
      }
    : null;

  const needsPayment =
    result &&
    result.feePaisa > 0 &&
    !result.feePaid &&
    result.status !== "REJECTED";
  const isPaymentPendingVerification =
    needsPayment && result.payment?.status === "PENDING";

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        {/* Search Form Card */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8"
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

          <motion.button
            type="submit"
            disabled={busy}
            whileHover={busy ? undefined : { scale: 1.02 }}
            whileTap={busy ? undefined : { scale: 0.96 }}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#214A1E] px-7 text-[13.5px] font-bold text-[#E8EFE4] shadow-sm transition-colors hover:bg-[#335C30] disabled:opacity-60 sm:w-auto cursor-pointer"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            {busy ? "Checking..." : "Check Status"}
          </motion.button>
        </motion.form>

        {/* Animated Guide (shown before search) */}
        <AnimatePresence mode="wait">
          {!result && !busy && (
            <motion.div
              key="guide"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              {GUIDE_STEPS.map((g, idx) => {
                const Icon = g.icon;
                return (
                  <motion.div
                    key={g.number}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.08 + idx * 0.08,
                      duration: 0.32,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="rounded-2xl border border-border bg-card/70 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-[11px] font-bold text-muted-foreground">
                        STEP {g.number}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[13.5px] font-bold text-foreground">
                      {g.title}
                    </h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                      {g.desc}
                    </p>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Animated Result View */}
          {result && statusMeta && (
            <motion.div
              key={result.trackingCode}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {/* Congratulations Banner for Approved / Enrolled */}
              {isApprovedOrEnrolled && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="flex flex-col gap-3 rounded-3xl bg-[#214A1E] p-6 text-[#E8EFE4] shadow-lg sm:flex-row sm:items-center sm:p-7"
                >
                  <motion.div
                    initial={{ rotate: -14, scale: 0.7 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.1 }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#90B96D] text-[#152414]"
                  >
                    <PartyPopper className="h-6 w-6" strokeWidth={2.2} />
                  </motion.div>
                  <div>
                    <h3 className="text-[20px] font-extrabold text-white">
                      Congratulations, {result.studentName}!
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-[#E8EFE4]/85">
                      {result.status === "ENROLLED"
                        ? `Your admission at ${result.schoolName} (${result.className}) is complete. Welcome to the institution!`
                        : `Your application (${result.trackingCode}) for ${result.className} at ${result.schoolName} has been approved. Follow the institution note below to complete enrollment.`}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Rejected Banner */}
              {result.status === "REJECTED" && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-destructive"
                >
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <h3 className="text-[15px] font-bold">{statusMeta.headline}</h3>
                    <p className="mt-0.5 text-[13px] opacity-90">
                      {statusMeta.description}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Main Status Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06, duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-3xl border border-border bg-card p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] font-semibold text-muted-foreground">
                        {result.trackingCode}
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={handleCopyCode}
                        aria-label="Copy tracking code"
                        className="inline-flex h-6 items-center gap-1 rounded-md border border-border px-1.5 text-[10.5px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {copied ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copied ? "Copied" : "Copy"}
                      </motion.button>
                    </div>
                    <h2 className="mt-1.5 text-[22px] font-extrabold text-foreground">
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

                  <motion.span
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 450, damping: 22 }}
                    className={`rounded-full px-3.5 py-1 text-[12px] font-bold ${statusMeta.badge}`}
                  >
                    {statusMeta.label}
                  </motion.span>
                </div>

                {/* Friendly status summary line */}
                {result.status !== "REJECTED" && (
                  <div className="mt-4 rounded-2xl border border-border bg-background/70 px-4 py-3 text-[13px]">
                    <span className="font-bold text-foreground">
                      {statusMeta.headline}:{" "}
                    </span>
                    <span className="text-muted-foreground">
                      {statusMeta.description}
                    </span>
                  </div>
                )}

                {/* Animated Connected Progress Stepper */}
                {result.status !== "REJECTED" && (
                  <div className="mt-6">
                    {/* Desktop horizontal animated progress line */}
                    <div className="relative hidden sm:block">
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPercent}%` }}
                          transition={{
                            duration: 0.75,
                            delay: 0.15,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="h-full rounded-full bg-[#214A1E] dark:bg-[#90B96D]"
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-5 gap-2">
                        {STEPS.map((step, idx) => {
                          const done = activeStepIdx > idx;
                          const isCurrent = activeStepIdx === idx;
                          return (
                            <motion.div
                              key={step.key}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.12 + idx * 0.08, duration: 0.3 }}
                              className="flex flex-col items-center text-center"
                            >
                              <div className="relative -mt-[23px] mb-2">
                                {isCurrent && (
                                  <motion.span
                                    animate={{
                                      scale: [1, 1.55, 1],
                                      opacity: [0.45, 0, 0.45],
                                    }}
                                    transition={{
                                      duration: 2,
                                      repeat: Infinity,
                                      ease: "easeInOut",
                                    }}
                                    className="absolute inset-0 rounded-full bg-[#90B96D]"
                                  />
                                )}
                                <span
                                  className={cn(
                                    "relative flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors",
                                    done || isCurrent
                                      ? "border-[#214A1E] bg-[#214A1E] text-white dark:border-[#90B96D] dark:bg-[#90B96D] dark:text-[#152414]"
                                      : "border-border bg-card text-muted-foreground"
                                  )}
                                >
                                  {done ? (
                                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                                  ) : (
                                    <span className="font-mono text-[10px] font-bold">
                                      {idx + 1}
                                    </span>
                                  )}
                                </span>
                              </div>
                              <span
                                className={cn(
                                  "text-[12px] font-semibold",
                                  done || isCurrent
                                    ? "text-foreground"
                                    : "text-muted-foreground"
                                )}
                              >
                                {step.label}
                              </span>
                              <span className="text-[10.5px] text-muted-foreground">
                                {step.hint}
                              </span>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile vertical compact stepper */}
                    <div className="grid grid-cols-1 gap-2 sm:hidden">
                      {STEPS.map((step, idx) => {
                        const done = activeStepIdx >= idx;
                        const isCurrent = activeStepIdx === idx;
                        return (
                          <motion.div
                            key={step.key}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.08 + idx * 0.06 }}
                            className={cn(
                              "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-[12.5px]",
                              isCurrent
                                ? "border-[#214A1E] bg-[#E8EFE4]/70 font-bold text-[#214A1E] dark:border-[#90B96D] dark:bg-[#90B96D]/15 dark:text-[#90B96D]"
                                : done
                                ? "border-border bg-background font-semibold text-foreground"
                                : "border-border/60 bg-background/50 text-muted-foreground"
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <CheckCircle2
                                className={cn(
                                  "h-4 w-4",
                                  done
                                    ? "text-[#214A1E] dark:text-[#90B96D]"
                                    : "text-muted-foreground/35"
                                )}
                              />
                              {step.label}
                            </span>
                            <span className="text-[11px] font-normal opacity-80">
                              {isCurrent ? "Current" : step.hint}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Key Info Grid */}
                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 text-[13px] sm:grid-cols-3">
                  <div>
                    <div className="text-muted-foreground">Admission Cycle</div>
                    <div className="mt-0.5 font-semibold text-foreground">
                      {result.cycleTitle}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Submitted On</div>
                    <div className="mt-0.5 font-mono font-semibold text-foreground">
                      {result.submittedAt}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Application Fee</div>
                    <div className="mt-0.5 flex items-center gap-2 font-semibold text-foreground">
                      {result.feePaisa > 0 ? (
                        <>
                          <span>৳{(result.feePaisa / 100).toLocaleString("en-BD")}</span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                              result.feePaid
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : isPaymentPendingVerification
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                : "bg-destructive/15 text-destructive"
                            )}
                          >
                            {result.feePaid
                              ? "Verified"
                              : isPaymentPendingVerification
                              ? "Pending"
                              : "Unpaid"}
                          </span>
                        </>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">Free</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Submitted Document & Requirements */}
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
                          <span className="font-semibold text-foreground">
                            Submitted Document
                          </span>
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
              </motion.div>

              {/* Inline Fee Payment Card (when fee > 0 and not yet verified) */}
              {needsPayment && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-3xl border border-border bg-card p-6 sm:p-7 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        {isPaymentPendingVerification ? (
                          <Clock className="h-4 w-4" />
                        ) : (
                          <Wallet className="h-4 w-4" />
                        )}
                      </span>
                      <div>
                        <h3 className="text-[15px] font-bold text-foreground">
                          {isPaymentPendingVerification
                            ? "Payment Verification Pending"
                            : "Complete Admission Fee Payment"}
                        </h3>
                        <p className="text-[12px] text-muted-foreground">
                          {isPaymentPendingVerification
                            ? `Submitted via ${result.payment!.provider.toUpperCase()} · TrxID: ${result.payment!.gatewayRef}`
                            : "Choose bKash, Nagad, or Card / Bank and submit your Transaction ID."}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[14px] font-bold text-foreground">
                      ৳{(result.feePaisa / 100).toLocaleString("en-BD")}
                    </span>
                  </div>

                  {!isPaymentPendingVerification && (
                    <form onSubmit={handlePayNow} className="space-y-4 pt-1">
                      <div className="grid grid-cols-3 gap-2.5">
                        {PAYMENT_METHODS.map((pm) => {
                          const active = payProvider === pm.id;
                          return (
                            <motion.button
                              key={pm.id}
                              type="button"
                              whileHover={{ y: -1 }}
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setPayProvider(pm.id)}
                              className={cn(
                                "flex flex-col items-center justify-center gap-1 rounded-xl border p-3 transition-colors cursor-pointer",
                                active
                                  ? "border-[#214A1E] bg-[#E8EFE4]/60 dark:border-[#90B96D] dark:bg-[#90B96D]/10"
                                  : "border-border bg-background hover:border-primary/40"
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold",
                                  pm.badgeClass
                                )}
                              >
                                {pm.id === "sslcommerz" ? (
                                  <CreditCard className="h-3 w-3" />
                                ) : (
                                  <Smartphone className="h-3 w-3" />
                                )}
                                {pm.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>

                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <input
                          required
                          value={payRef}
                          onChange={(e) => setPayRef(e.target.value)}
                          placeholder={
                            PAYMENT_METHODS.find((m) => m.id === payProvider)?.placeholder
                          }
                          className={`${inputClass} flex-1 font-mono uppercase`}
                        />
                        <FeedbackButton
                          type="submit"
                          size="lg"
                          state={payState}
                          idleLabel="Submit Payment"
                          loadingLabel="Submitting..."
                          addedLabel="Submitted"
                          className="sm:w-auto w-full rounded-full"
                          icon={<ShieldCheck className="h-4 w-4" />}
                        />
                      </div>
                    </form>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
