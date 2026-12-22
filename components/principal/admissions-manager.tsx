"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Eye, EyeOff, FileText, Loader2, Plus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import {
  createAdmissionCycleAction,
  enrollApprovedApplicantAction,
  reviewAdmissionApplicationAction,
  toggleAdmissionCycleAction,
} from "@/modules/admissions/actions";
import type { AdmissionStatus } from "@/generated/prisma/enums";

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
    schoolClass: { name: string };
  };
}

const STATUS_STYLE: Record<AdmissionStatus, string> = {
  SUBMITTED: "bg-muted text-foreground",
  UNDER_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  SHORTLISTED: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  APPROVED: "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#30E3CA]",
  REJECTED: "bg-destructive/15 text-destructive",
  ENROLLED: "bg-[#90B96D] text-white",
};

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
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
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
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const filteredApps =
    statusFilter === "ALL"
      ? applications
      : applications.filter((a) => a.status === statusFilter);

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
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
    setCreating(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to create admission cycle");
      return;
    }

    toast.success("Admission cycle published");
    setTitle("");
    setRequirements("");
    router.refresh();
  };

  const handleToggleCycle = async (cycle: CycleRow) => {
    setBusyId(cycle.id);
    const res = await toggleAdmissionCycleAction({
      cycleId: cycle.id,
      isPublished: !cycle.isPublished,
    });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to update cycle");
      return;
    }
    toast.success(cycle.isPublished ? "Cycle hidden from public" : "Cycle published");
    router.refresh();
  };

  const handleReview = async (
    applicationId: string,
    status: Exclude<AdmissionStatus, "ENROLLED">
  ) => {
    setBusyId(applicationId);
    const reviewNote = noteByApp[applicationId]?.trim() || undefined;
    const res = await reviewAdmissionApplicationAction({
      applicationId,
      status,
      reviewNote,
    });
    setBusyId(null);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update status");
      return;
    }
    toast.success(`Application marked ${status.replace("_", " ")}`);
    router.refresh();
  };

  const handleEnroll = async (app: ApplicationRow) => {
    const classObj = classes.find((c) => c.id === app.cycle.classId);
    const sectionId = selectedSectionByApp[app.id] ?? classObj?.sections[0]?.id;
    if (!sectionId) {
      toast.error("Create a section for this class first before enrolling.");
      return;
    }

    setBusyId(app.id);
    const res = await enrollApprovedApplicantAction({
      applicationId: app.id,
      sectionId,
    });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error ?? "Enrollment failed");
      return;
    }

    toast.success(`Enrolled as ${res.studentCode} (Roll #${res.rollNumber})`);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Create Admission Cycle */}
      <form
        onSubmit={handleCreateCycle}
        className="space-y-4 rounded-2xl border border-border bg-card p-6"
      >
        <div>
          <h2 className="text-[16px] font-semibold text-foreground">
            Create Admission Cycle
          </h2>
          <p className="text-[12.5px] text-muted-foreground">
            Published cycles appear automatically on your public institution profile with an Apply
            Online button.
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
          <Button type="submit" disabled={creating || !sessionId || !classId}>
            {creating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Publish Cycle
          </Button>
        </div>
      </form>

      {/* Active Cycles */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-[16px] font-semibold text-foreground">Admission Cycles</h2>
        {cycles.length === 0 ? (
          <p className="mt-4 text-[13px] text-muted-foreground">No admission cycles created yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11.5px] uppercase text-muted-foreground">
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
                  <tr key={c.id}>
                    <td className="py-3 pr-3 font-semibold text-foreground">{c.title}</td>
                    <td className="py-3 pr-3 text-muted-foreground">
                      {c.schoolClass.name} · {c.session.name}
                    </td>
                    <td className="py-3 pr-3 tabular-nums">{c.seatLimit}</td>
                    <td className="py-3 pr-3 font-mono tabular-nums">
                      {c.feePaisa > 0 ? `৳${(c.feePaisa / 100).toLocaleString("en-BD")}` : "Free"}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12px] text-muted-foreground">
                      {c.closesAt.slice(0, 10)}
                    </td>
                    <td className="py-3 pr-3 font-semibold tabular-nums">{c.applicationCount}</td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() => handleToggleCycle(c)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                          c.isPublished
                            ? "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#30E3CA]"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {c.isPublished ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {c.isPublished ? "Published" : "Draft"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Applications Queue */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold text-foreground">
            Applications Queue ({filteredApps.length})
          </h2>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-[12.5px] text-foreground"
          >
            <option value="ALL">All statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ENROLLED">Enrolled</option>
          </select>
        </div>

        {filteredApps.length === 0 ? (
          <p className="mt-5 text-[13px] text-muted-foreground">No applications found.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11.5px] uppercase text-muted-foreground">
                  <th className="py-2.5 pr-3">Tracking / Applicant</th>
                  <th className="py-2.5 pr-3">Class / Cycle</th>
                  <th className="py-2.5 pr-3">Guardian</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredApps.map((app) => {
                  const classObj = classes.find((c) => c.id === app.cycle.classId);
                  const sections = classObj?.sections ?? [];
                  const isBusy = busyId === app.id;

                  return (
                    <tr key={app.id}>
                      <td className="py-3 pr-3">
                        <div className="font-mono text-[11.5px] text-muted-foreground">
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
                            className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#214A1E] hover:underline"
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
                        <div className="text-[11.5px] text-muted-foreground">{app.cycle.title}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="text-foreground">{app.guardianName}</div>
                        <div className="font-mono text-[11.5px] text-muted-foreground">
                          {app.guardianPhone}
                        </div>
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
                      <td className="py-3 text-right">
                        {app.status === "ENROLLED" ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#90B96D]">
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
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleEnroll(app)}
                            >
                              {isBusy ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              Enroll
                            </Button>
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
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReview(app.id, "UNDER_REVIEW")}
                                className="rounded-lg border border-border px-2.5 py-1 text-[11.5px] font-semibold hover:bg-muted"
                              >
                                Review
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReview(app.id, "SHORTLISTED")}
                                className="rounded-lg border border-border px-2.5 py-1 text-[11.5px] font-semibold hover:bg-muted"
                              >
                                Shortlist
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReview(app.id, "APPROVED")}
                                className="rounded-lg bg-[#214A1E] px-2.5 py-1 text-[11.5px] font-semibold text-[#E8EFE4] hover:bg-[#335C30]"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReview(app.id, "REJECTED")}
                                className="rounded-lg border border-destructive/30 px-2.5 py-1 text-[11.5px] font-semibold text-destructive hover:bg-destructive/10"
                              >
                                Reject
                              </button>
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
      </div>
    </div>
  );
}
