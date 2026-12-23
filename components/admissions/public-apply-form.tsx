"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Check,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Loader2,
  ShieldCheck,
  Smartphone,
  Upload,
  Wallet,
} from "lucide-react";
import { submitAdmissionApplicationAction } from "@/modules/admissions/actions";
import { toast } from "@/components/shared/toast-provider";
import { DrawCheckmark } from "@/components/shared/gsap-effects";
import { cn } from "@/lib/utils";

type PaymentOption = "bkash" | "nagad" | "sslcommerz" | "later";

const PAYMENT_OPTIONS: {
  id: PaymentOption;
  label: string;
  sublabel: string;
  badgeClass: string;
  placeholder: string;
  hint: string;
}[] = [
  {
    id: "bkash",
    label: "bKash",
    sublabel: "Send Money / Payment",
    badgeClass: "bg-[#E2136E] text-white",
    placeholder: "e.g. BKX9A2C4D1",
    hint: "Complete your bKash payment and enter the Transaction ID (TrxID) below for verification.",
  },
  {
    id: "nagad",
    label: "Nagad",
    sublabel: "Mobile Banking",
    badgeClass: "bg-[#F6921E] text-white",
    placeholder: "e.g. 72A9X4B1",
    hint: "Complete your Nagad payment and enter the Transaction ID (TrxID) below for verification.",
  },
  {
    id: "sslcommerz",
    label: "Card / Bank",
    sublabel: "SSLCommerz / Online",
    badgeClass: "bg-[#1D4ED8] text-white",
    placeholder: "e.g. SSL2026ABC12",
    hint: "Enter your online payment / bank transfer reference number below for verification.",
  },
  {
    id: "later",
    label: "Pay Later",
    sublabel: "Via Track Page / Office",
    badgeClass: "bg-muted text-foreground",
    placeholder: "",
    hint: "You can submit now and complete payment later from the Track Admission page or at the school office.",
  },
];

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
  const [documentUrl, setDocumentUrl] = useState("");
  const [uploadingDoc, setUploadingDoc] = useState(false);

  // Payment state
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("bkash");
  const [paymentRef, setPaymentRef] = useState("");

  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState<{
    trackingCode: string;
    cycleTitle: string;
    feePaisa: number;
    paymentProvider?: string;
    paymentRef?: string;
  } | null>(null);

  const selectedCycle = cycles.find((c) => c.id === cycleId);
  const hasFee = Boolean(selectedCycle && selectedCycle.feePaisa > 0);
  const activePaymentMeta = PAYMENT_OPTIONS.find((p) => p.id === paymentOption)!;

  const inputClass =
    "h-10 w-full rounded-xl border border-border bg-background px-3 text-[13.5px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cycleId) {
      toast.error("Please select an admission cycle.");
      return;
    }
    if (hasFee && paymentOption !== "later" && paymentRef.trim().length < 4) {
      toast.error("Please enter your payment Transaction ID (TrxID) or select Pay Later.");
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
      documentUrl,
      paymentProvider:
        hasFee && paymentOption !== "later" ? paymentOption : undefined,
      paymentRef:
        hasFee && paymentOption !== "later" ? paymentRef.trim() : undefined,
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
      feePaisa: res.feePaisa ?? selectedCycle?.feePaisa ?? 0,
      paymentProvider: res.payment?.provider,
      paymentRef: res.payment?.gatewayRef,
    });
  };

  const handleCopy = async () => {
    if (!submitted) return;
    await navigator.clipboard.writeText(submitted.trackingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDocUpload = async (file: File) => {
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(
          data.error ?? "Direct upload needs login/storage — please paste a Google Drive link."
        );
        return;
      }
      setDocumentUrl(data.url);
      toast.success("Document uploaded!");
    } catch {
      toast.error("Upload failed. Please paste a Google Drive share link instead.");
    } finally {
      setUploadingDoc(false);
    }
  };

  if (submitted) {
    return (
      <MotionConfig reducedMotion="user">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl border border-[#90B96D]/40 bg-card p-8 text-center shadow-[0_16px_40px_-24px_rgba(22,184,141,0.35)]"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E8EFE4] dark:bg-[#90B96D]/20">
            <DrawCheckmark size={38} className="text-[#90B96D]" />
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
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleCopy}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[12px] font-semibold text-foreground hover:border-primary/40 cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#90B96D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy"}
            </motion.button>
          </div>

          {submitted.feePaisa > 0 && (
            <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-border bg-background px-4 py-3 text-[12.5px]">
              {submitted.paymentRef ? (
                <div className="flex items-center justify-center gap-2 text-amber-700 dark:text-amber-300">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    Payment submitted via{" "}
                    <strong className="uppercase">{submitted.paymentProvider}</strong> (TrxID:{" "}
                    <span className="font-mono">{submitted.paymentRef}</span>) — pending verification.
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 text-muted-foreground">
                  <Wallet className="h-4 w-4 shrink-0" />
                  <span>
                    Application fee:{" "}
                    <strong className="text-foreground">
                      ৳{(submitted.feePaisa / 100).toLocaleString("en-BD")}
                    </strong>{" "}
                    — you can pay anytime from the Track Application page.
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/admissions/track?code=${encodeURIComponent(submitted.trackingCode)}&school=${encodeURIComponent(schoolSlug)}`}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#214A1E] px-6 text-[13px] font-semibold text-[#E8EFE4] transition-colors hover:bg-[#2f632b]"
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
        </motion.div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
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

        {/* Document Submission */}
        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#214A1E]" />
            <h3 className="text-[15px] font-bold text-foreground">
              Required Documents (Link or File Upload)
            </h3>
          </div>
          <p className="text-[12.5px] text-muted-foreground">
            Paste a Google Drive / OneDrive share link (make sure viewing access is enabled) or
            upload a PDF/JPG file containing your birth certificate, photo, and previous mark sheet.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="url"
              value={documentUrl}
              onChange={(e) => setDocumentUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className={`${inputClass} flex-1 min-w-[220px]`}
            />
            <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-[12.5px] font-semibold text-foreground hover:border-primary/40">
              {uploadingDoc ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploadingDoc ? "Uploading..." : "Upload File"}
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleDocUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {/* Admission Fee Payment */}
        {hasFee && selectedCycle && (
          <div className="space-y-4 border-t border-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#214A1E]" />
                <h3 className="text-[15px] font-bold text-foreground">
                  Admission Fee Payment
                </h3>
              </div>
              <span className="inline-flex items-center rounded-full bg-[#E8EFE4] px-3 py-1 font-mono text-[13px] font-bold text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]">
                ৳{(selectedCycle.feePaisa / 100).toLocaleString("en-BD")}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PAYMENT_OPTIONS.map((opt) => {
                const selected = paymentOption === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    whileHover={{ y: -1.5 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    onClick={() => setPaymentOption(opt.id)}
                    className={cn(
                      "flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-[#214A1E] bg-[#E8EFE4]/60 shadow-sm dark:border-[#90B96D] dark:bg-[#90B96D]/10"
                        : "border-border bg-background hover:border-primary/40"
                    )}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold",
                          opt.badgeClass
                        )}
                      >
                        {opt.id === "sslcommerz" ? (
                          <CreditCard className="h-3 w-3" />
                        ) : opt.id === "later" ? (
                          <Clock className="h-3 w-3" />
                        ) : (
                          <Smartphone className="h-3 w-3" />
                        )}
                        {opt.label}
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-[#214A1E] dark:text-[#90B96D]" />
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {opt.sublabel}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={paymentOption}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="rounded-2xl border border-border bg-background p-4 space-y-3"
              >
                <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                  {activePaymentMeta.hint}
                </p>

                {paymentOption !== "later" && (
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-foreground">
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      required
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      placeholder={activePaymentMeta.placeholder}
                      className={`${inputClass} font-mono uppercase`}
                    />
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#90B96D]" />
                      <span>
                        Your payment reference is logged securely and verified by the school office.
                      </span>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-[12px] text-muted-foreground">
            You will receive a unique tracking code after submission to monitor status.
          </p>
          <motion.button
            type="submit"
            disabled={busy}
            whileHover={busy ? undefined : { scale: 1.02 }}
            whileTap={busy ? undefined : { scale: 0.96 }}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#214A1E] px-7 text-[13.5px] font-semibold text-[#E8EFE4] transition-colors hover:bg-[#2f632b] disabled:opacity-60 cursor-pointer"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Application
          </motion.button>
        </div>
      </form>
    </MotionConfig>
  );
}
