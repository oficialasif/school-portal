"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Plus,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { toast } from "@/components/shared/toast-provider";
import {
  createAdmissionCycleAction,
  enrollApprovedApplicantAction,
  reviewAdmissionApplicationAction,
  toggleAdmissionCycleAction,
  verifyAdmissionPaymentAction,
} from "@/modules/admissions/actions";
import type { AdmissionStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

interface SessionOption {
  id: string;
  name: string;
  isActive: boolean;
}

interface ClassOption {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
}

interface CycleRow {
  id: string;
  title: string;
  seatLimit: number;
  feePaisa: number;
  opensAt: string;
  closesAt: string;
  requirements: string | null;
  isPublished: boolean;
  session: { id: string; name: string };
  schoolClass: { id: string; name: string };
  applicationCount: number;
}

interface ApplicationRow {
  id: string;
  trackingCode: string;
  studentName: string;
  studentNameBn: string | null;
  gender: string | null;
  previousSchool: string | null;
  previousResult: string | null;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  documentUrl: string | null;
  status: AdmissionStatus;
  reviewNote: string | null;
  feePaid: boolean;
  enrolledStudentId: string | null;
  createdAt: string;
  cycle: {
    id: string;
    title: string;
    classId: string;
    feePaisa: number;
    schoolClass: { name: string };
  };
  payment: {
    provider: string;
    gatewayRef: string;
    amountPaisa: number;
    status: string;
    verifiedAt: string | null;
  } | null;
}

type AdmissionTab = "applications" | "cycles";
type PaymentFilter = "ALL" | "PAID" | "PENDING" | "UNPAID" | "FREE";

const STATUS_STYLE: Record<AdmissionStatus, string> = {
  SUBMITTED: "bg-muted text-foreground",
  UNDER_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  SHORTLISTED: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  APPROVED: "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#30E3CA]",
  REJECTED: "bg-destructive/15 text-destructive",
  ENROLLED: "bg-[#214A1E] text-[#E8EFE4]",
};

const STATUS_FILTERS: { id: string; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "SUBMITTED", label: "Submitted" },
  { id: "UNDER_REVIEW", label: "Review" },
  { id: "SHORTLISTED", label: "Shortlisted" },
  { id: "APPROVED", label: "Approved" },
  { id: "REJECTED", label: "Rejected" },
  { id: "ENROLLED", label: "Enrolled" },
];

function useFeedbackMap() {
  const [states, setStates] = useState<Record<string, ButtonFeedbackState>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const set = (key: string, next: ButtonFeedbackState, resetMs?: number) => {
    if (timers.current[key]) {
      clearTimeout(timers.current[key]);
      delete timers.current[key];
    }
    setStates((prev) => ({ ...prev, [key]: next }));
    if (resetMs) {
      timers.current[key] = setTimeout(() => {
        setStates((prev) => ({ ...prev, [key]: "idle" }));
      }, resetMs);
    }
  };

  const get = (key: string): ButtonFeedbackState => states[key] ?? "idle";
  return { get, set };
}

export function AdmissionsManager({
  sessions,
  classes,
  cycles,
  applications,
}: {
  sessions: SessionOption[];
  classes: ClassOption[];
  cycles: CycleRow[];
  applications: ApplicationRow[];
}) {
  const router = useRouter();
  const feedback = useFeedbackMap();

  const [activeTab, setActiveTab] = useState<AdmissionTab>(
    applications.length > 0 || cycles.length > 0 ? "applications" : "cycles"
  );

  // Filters for Applications Queue
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [cycleFilter, setCycleFilter] = useState<string>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL");

  // Row states
  const [selectedSectionByApp, setSelectedSectionByApp] = useState<Record<string, string>>({});
  const [noteByApp, setNoteByApp] = useState<Record<string, string>>({});

  // Cycle form state
  const [title, setTitle] = useState("");
  const [sessionId, setSessionId] = useState(
    sessions.find((s) => s.isActive)?.id ?? sessions[0]?.id ?? ""
  );
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [seatLimit, setSeatLimit] = useState("40");
  const [feeTaka, setFeeTaka] = useState("500");
  const [opensAt, setOpensAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [closesAt, setClosesAt] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [requirements, setRequirements] = useState("");

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: applications.length };
    for (const st of STATUS_FILTERS) {
      if (st.id !== "ALL") map[st.id] = 0;
    }
    for (const a of applications) {
      map[a.status] = (map[a.status] ?? 0) + 1;
    }
    return map;
  }, [applications]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (cycleFilter !== "ALL" && a.cycle.id !== cycleFilter) return false;
      if (paymentFilter !== "ALL") {
        if (paymentFilter === "FREE" && a.cycle.feePaisa > 0) return false;
        if (paymentFilter === "PAID" && !(a.cycle.feePaisa > 0 && a.feePaid)) return false;
        if (
          paymentFilter === "PENDING" &&
          !(a.cycle.feePaisa > 0 && !a.feePaid && a.payment?.status === "PENDING")
        )
          return false;
        if (
          paymentFilter === "UNPAID" &&
          !(a.cycle.feePaisa > 0 && !a.feePaid && a.payment?.status !== "PENDING")
        )
          return false;
      }
      if (!q) return true;
      const hay = `${a.trackingCode} ${a.studentName} ${a.guardianName} ${a.guardianPhone} ${a.cycle.title} ${a.cycle.schoolClass.name} ${a.payment?.gatewayRef ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [applications, query, statusFilter, cycleFilter, paymentFilter]);

  const hasFilters =
    query.trim().length > 0 ||
    statusFilter !== "ALL" ||
    cycleFilter !== "ALL" ||
    paymentFilter !== "ALL";

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
    setCycleFilter("ALL");
    setPaymentFilter("ALL");
  };

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    feedback.set("create-cycle", "loading");
    const res = await createAdmissionCycleAction({
      sessionId,
      classId,
      title,
      seatLimit: Number(seatLimit),
      feeTaka: Number(feeTaka) || 0,
      opensAt,
      closesAt,
      requirements,
      isPublished: true,
    });
    if (!res.ok) {
      feedback.set("create-cycle", "error", 2200);
      toast.error(res.error ?? "Failed to create admission cycle");
      return;
    }
    feedback.set("create-cycle", "added", 2200);
    setTitle("");
    setRequirements("");
    router.refresh();
  };

  const handleToggleCycle = async (cycle: CycleRow) => {
    const key = `toggle-${cycle.id}`;
    feedback.set(key, "loading");
    const res = await toggleAdmissionCycleAction({
      cycleId: cycle.id,
      isPublished: !cycle.isPublished,
    });
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to update cycle");
      return;
    }
    feedback.set(key, "added", 1500);
    router.refresh();
  };

  const handleReview = async (
    applicationId: string,
    status: Exclude<AdmissionStatus, "ENROLLED">
  ) => {
    const key = `rev-${applicationId}-${status}`;
    feedback.set(key, "loading");
    const reviewNote = noteByApp[applicationId]?.trim() || undefined;
    const res = await reviewAdmissionApplicationAction({
      applicationId,
      status,
      reviewNote,
    });
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to update status");
      return;
    }
    feedback.set(key, "added", 1600);
    router.refresh();
  };

  const handleEnroll = async (app: ApplicationRow) => {
    const classObj = classes.find((c) => c.id === app.cycle.classId);
    const sectionId = selectedSectionByApp[app.id] ?? classObj?.sections[0]?.id;
    if (!sectionId) {
      toast.error("Create a section for this class first before enrolling.");
      return;
    }
    const key = `enroll-${app.id}`;
    feedback.set(key, "loading");
    const res = await enrollApprovedApplicantAction({
      applicationId: app.id,
      sectionId,
    });
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Enrollment failed");
      return;
    }
    feedback.set(key, "added", 2000);
    router.refresh();
  };

  const handleVerifyPayment = async (applicationId: string) => {
    const key = `pay-${applicationId}`;
    feedback.set(key, "loading");
    const res = await verifyAdmissionPaymentAction({ applicationId });
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to verify payment");
      return;
    }
    feedback.set(key, "added", 2000);
    router.refresh();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        {/* Clean 2-Tab Switcher */}
        <div className="inline-flex items-center gap-1 rounded-2xl border border-border bg-card p-1.5">
          {[
            {
              id: "applications" as const,
              label: "Applications Queue",
              count: applications.length,
              icon: ClipboardList,
            },
            {
              id: "cycles" as const,
              label: "Admission Cycles",
              count: cycles.length,
              icon: CalendarPlus,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative inline-flex h-9 items-center gap-2 rounded-xl px-4 text-[13px] font-medium transition-colors cursor-pointer",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="admissions-active-tab"
                    transition={{ type: "spring", stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-primary shadow-xs"
                  />
                )}
                <Icon className="relative h-4 w-4" />
                <span className="relative">{tab.label}</span>
                <span
                  className={cn(
                    "relative rounded-full px-1.5 py-0.5 font-mono text-[10.5px] font-semibold",
                    active
                      ? "bg-white/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* 1. Applications Queue Tab */}
          {activeTab === "applications" && (
            <motion.section
              key="applications"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="space-y-3 border-b border-border p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Applications ({filteredApps.length}
                    {hasFilters ? ` of ${applications.length}` : ""})
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-56">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search code, name, phone, TrxID..."
                        className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      />
                    </div>

                    <select
                      value={cycleFilter}
                      onChange={(e) => setCycleFilter(e.target.value)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground"
                    >
                      <option value="ALL">All cycles</option>
                      {cycles.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.schoolClass.name})
                        </option>
                      ))}
                    </select>

                    <select
                      value={paymentFilter}
                      onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground"
                    >
                      <option value="ALL">All payments</option>
                      <option value="PAID">Paid &amp; verified</option>
                      <option value="PENDING">Pending verification</option>
                      <option value="UNPAID">Unpaid</option>
                      <option value="FREE">Free</option>
                    </select>

                    {hasFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-input bg-background px-2.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Quick Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {STATUS_FILTERS.map((st) => {
                    const active = statusFilter === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStatusFilter(active && st.id !== "ALL" ? "ALL" : st.id)}
                        className={cn(
                          "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition-colors cursor-pointer",
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {st.label}
                        <span className="font-mono text-[10px] opacity-75">
                          {statusCounts[st.id] ?? 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredApps.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-[13.5px] font-medium text-foreground">
                    {applications.length === 0
                      ? "No admission applications yet"
                      : "No applications match your filters"}
                  </p>
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    {applications.length === 0
                      ? "Publish an admission cycle in the Admission Cycles tab to start receiving applications."
                      : "Try clearing one or more filters."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[840px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/35 text-[11.5px] uppercase tracking-wider text-muted-foreground">
                        <th className="px-5 py-2.5 font-semibold">Tracking / Applicant</th>
                        <th className="py-2.5 pr-3 font-semibold">Class / Cycle</th>
                        <th className="py-2.5 pr-3 font-semibold">Guardian</th>
                        <th className="py-2.5 pr-3 font-semibold">Payment</th>
                        <th className="py-2.5 pr-3 font-semibold">Status</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {filteredApps.map((app) => {
                        const classObj = classes.find((c) => c.id === app.cycle.classId);
                        const sections = classObj?.sections ?? [];

                        return (
                          <tr key={app.id} className="hover:bg-muted/20">
                            <td className="px-5 py-3">
                              <div className="font-mono text-[11px] text-muted-foreground">
                                {app.trackingCode} · {app.createdAt}
                              </div>
                              <div className="font-semibold text-foreground">{app.studentName}</div>
                              {app.previousSchool && (
                                <div className="text-[11.5px] text-muted-foreground">
                                  Prev: {app.previousSchool}
                                  {app.previousResult ? ` (${app.previousResult})` : ""}
                                </div>
                              )}
                              {app.documentUrl && (
                                <a
                                  href={app.documentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#214A1E] hover:underline dark:text-[#90B96D]"
                                >
                                  <FileText className="h-3 w-3" />
                                  View Document
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              <div className="font-medium text-foreground">
                                {app.cycle.schoolClass.name}
                              </div>
                              <div className="text-[11.5px] text-muted-foreground">
                                {app.cycle.title}
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <div className="text-foreground">{app.guardianName}</div>
                              <div className="font-mono text-[11.5px] text-muted-foreground">
                                {app.guardianPhone}
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              {app.cycle.feePaisa <= 0 ? (
                                <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                  Free
                                </span>
                              ) : app.feePaid ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Paid
                                  </span>
                                  {app.payment && (
                                    <div className="font-mono text-[10.5px] text-muted-foreground">
                                      {app.payment.provider.toUpperCase()} · {app.payment.gatewayRef}
                                    </div>
                                  )}
                                </div>
                              ) : app.payment?.status === "PENDING" ? (
                                <div className="space-y-1">
                                  <div className="font-mono text-[10.5px] text-amber-700 dark:text-amber-300">
                                    {app.payment.provider.toUpperCase()} · {app.payment.gatewayRef}
                                  </div>
                                  <FeedbackButton
                                    size="sm"
                                    variant="subtle"
                                    className="h-6 px-2 text-[10.5px]"
                                    state={feedback.get(`pay-${app.id}`)}
                                    idleLabel="Verify"
                                    loadingLabel="..."
                                    addedLabel="Verified"
                                    onClick={() => handleVerifyPayment(app.id)}
                                  />
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex rounded-full bg-destructive/10 px-2 py-0.5 text-[10.5px] font-semibold text-destructive">
                                    Unpaid · ৳{(app.cycle.feePaisa / 100).toLocaleString("en-BD")}
                                  </span>
                                  <div>
                                    <FeedbackButton
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-[10.5px]"
                                      state={feedback.get(`pay-${app.id}`)}
                                      idleLabel="Mark Paid"
                                      loadingLabel="..."
                                      addedLabel="Paid"
                                      onClick={() => handleVerifyPayment(app.id)}
                                    />
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  STATUS_STYLE[app.status]
                                }`}
                              >
                                {app.status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              {app.status === "ENROLLED" ? (
                                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-4 w-4" />
                                  Enrolled
                                </span>
                              ) : app.status === "APPROVED" ? (
                                <div className="inline-flex items-center gap-2">
                                  {sections.length > 0 && (
                                    <select
                                      value={selectedSectionByApp[app.id] ?? sections[0].id}
                                      onChange={(e) =>
                                        setSelectedSectionByApp((prev) => ({
                                          ...prev,
                                          [app.id]: e.target.value,
                                        }))
                                      }
                                      className="h-8 rounded-lg border border-input bg-background px-2 text-[12px]"
                                    >
                                      {sections.map((sec) => (
                                        <option key={sec.id} value={sec.id}>
                                          Sec {sec.name}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  <FeedbackButton
                                    size="sm"
                                    state={feedback.get(`enroll-${app.id}`)}
                                    idleLabel="Enroll"
                                    loadingLabel="..."
                                    addedLabel="Enrolled"
                                    icon={<UserPlus className="h-3.5 w-3.5" />}
                                    onClick={() => handleEnroll(app)}
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col items-end gap-1.5">
                                  <input
                                    value={noteByApp[app.id] ?? app.reviewNote ?? ""}
                                    onChange={(e) =>
                                      setNoteByApp((prev) => ({
                                        ...prev,
                                        [app.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Optional note for applicant..."
                                    className="h-7 w-48 rounded-lg border border-input bg-background px-2 text-[11px] text-foreground placeholder:text-muted-foreground"
                                  />
                                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                                    <FeedbackButton
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-[11px]"
                                      state={feedback.get(`rev-${app.id}-UNDER_REVIEW`)}
                                      idleLabel="Review"
                                      loadingLabel="..."
                                      addedLabel="Done"
                                      onClick={() => handleReview(app.id, "UNDER_REVIEW")}
                                    />
                                    <FeedbackButton
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-[11px]"
                                      state={feedback.get(`rev-${app.id}-SHORTLISTED`)}
                                      idleLabel="Shortlist"
                                      loadingLabel="..."
                                      addedLabel="Done"
                                      onClick={() => handleReview(app.id, "SHORTLISTED")}
                                    />
                                    <FeedbackButton
                                      size="sm"
                                      className="h-6 px-2.5 text-[11px] bg-[#214A1E] hover:bg-[#2f632b]"
                                      state={feedback.get(`rev-${app.id}-APPROVED`)}
                                      idleLabel="Approve"
                                      loadingLabel="..."
                                      addedLabel="Approved"
                                      onClick={() => handleReview(app.id, "APPROVED")}
                                    />
                                    <FeedbackButton
                                      size="sm"
                                      variant="outline"
                                      className="h-6 px-2 text-[11px] border-destructive/30 text-destructive hover:bg-destructive/10"
                                      state={feedback.get(`rev-${app.id}-REJECTED`)}
                                      idleLabel="Reject"
                                      loadingLabel="..."
                                      addedLabel="Done"
                                      onClick={() => handleReview(app.id, "REJECTED")}
                                    />
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.section>
          )}

          {/* 2. Admission Cycles Tab */}
          {activeTab === "cycles" && (
            <motion.div
              key="cycles"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {/* Create Cycle Form */}
              <form
                onSubmit={handleCreateCycle}
                className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
              >
                <div>
                  <h2 className="text-[15.5px] font-semibold text-foreground">
                    Create Admission Cycle
                  </h2>
                  <p className="text-[12.5px] text-muted-foreground">
                    Published cycles appear automatically on your public institution profile with an Apply Online button.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Cycle title (e.g. Admission 2027)"
                    className={`${inputClass} sm:col-span-2`}
                  />
                  <select
                    required
                    value={sessionId}
                    onChange={(e) => setSessionId(e.target.value)}
                    className={inputClass}
                  >
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {s.isActive ? " (Active)" : ""}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className={inputClass}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={seatLimit}
                    onChange={(e) => setSeatLimit(e.target.value)}
                    placeholder="Seat limit"
                    className={inputClass}
                  />
                  <input
                    type="number"
                    min={0}
                    value={feeTaka}
                    onChange={(e) => setFeeTaka(e.target.value)}
                    placeholder="Fee (BDT)"
                    className={inputClass}
                  />
                  <input
                    type="date"
                    required
                    value={opensAt}
                    onChange={(e) => setOpensAt(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    type="date"
                    required
                    value={closesAt}
                    onChange={(e) => setClosesAt(e.target.value)}
                    className={inputClass}
                  />
                  <input
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Requirements / notes (optional)"
                    className={`${inputClass} sm:col-span-2 lg:col-span-3`}
                  />
                  <FeedbackButton
                    type="submit"
                    disabled={!sessionId || !classId}
                    state={feedback.get("create-cycle")}
                    idleLabel="Publish Cycle"
                    loadingLabel="Publishing..."
                    addedLabel="Published"
                    icon={<Plus className="h-4 w-4" />}
                  />
                </div>
              </form>

              {/* Active Cycles Table */}
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <h2 className="text-[15.5px] font-semibold text-foreground">
                  Published &amp; Draft Cycles ({cycles.length})
                </h2>
                {cycles.length === 0 ? (
                  <p className="mt-4 text-[13px] text-muted-foreground">
                    No admission cycles created yet.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-border text-[11.5px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-2 pr-3">Title</th>
                          <th className="py-2 pr-3">Class / Session</th>
                          <th className="py-2 pr-3">Seats</th>
                          <th className="py-2 pr-3">Fee</th>
                          <th className="py-2 pr-3">Deadline</th>
                          <th className="py-2 pr-3">Applicants</th>
                          <th className="py-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {cycles.map((c) => (
                          <tr key={c.id} className="hover:bg-muted/20">
                            <td className="py-3 pr-3 font-semibold text-foreground">{c.title}</td>
                            <td className="py-3 pr-3 text-muted-foreground">
                              {c.schoolClass.name} · {c.session.name}
                            </td>
                            <td className="py-3 pr-3 tabular-nums">{c.seatLimit}</td>
                            <td className="py-3 pr-3 font-mono tabular-nums">
                              {c.feePaisa > 0
                                ? `৳${(c.feePaisa / 100).toLocaleString("en-BD")}`
                                : "Free"}
                            </td>
                            <td className="py-3 pr-3 font-mono text-[12px] text-muted-foreground">
                              {c.closesAt.slice(0, 10)}
                            </td>
                            <td className="py-3 pr-3 font-semibold tabular-nums">
                              {c.applicationCount}
                            </td>
                            <td className="py-3 text-right">
                              <FeedbackButton
                                size="sm"
                                variant={c.isPublished ? "subtle" : "outline"}
                                className="h-7 rounded-full px-3 text-[11.5px]"
                                state={feedback.get(`toggle-${c.id}`)}
                                idleLabel={c.isPublished ? "Published" : "Draft"}
                                loadingLabel="..."
                                addedLabel="Updated"
                                icon={
                                  c.isPublished ? (
                                    <Eye className="h-3 w-3" />
                                  ) : (
                                    <EyeOff className="h-3 w-3" />
                                  )
                                }
                                onClick={() => handleToggleCycle(c)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
