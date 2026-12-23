"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Plus, Search, X } from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { admitStudentAction } from "@/modules/people/actions";
import { updateStudentStatusAction } from "@/modules/people/crud-actions";

interface ClassOpt {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
}

interface StudentRow {
  id: string;
  studentCode: string;
  fullName: string;
  className: string;
  sectionName: string;
  rollNumber: number;
  guardianName: string;
  guardianPhone: string;
  status: string;
}

export function StudentsManager({
  classes,
  students,
}: {
  classes: ClassOpt[];
  students: StudentRow[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [stuCode, setStuCode] = useState("");
  const [stuName, setStuName] = useState("");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const sections = classes.find((c) => c.id === classId)?.sections ?? [];
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? "");
  const [rollNumber, setRollNumber] = useState(String(students.length + 1));
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");

  const [admitState, setAdmitState] = useState<ButtonFeedbackState>("idle");
  const [admitError, setAdmitError] = useState<string | null>(null);
  const [savedRowId, setSavedRowId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== "ALL" && s.className !== classFilter) return false;
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.guardianPhone.includes(q)
      );
    });
  }, [students, query, classFilter, statusFilter]);

  const classOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.className))).sort(),
    [students]
  );

  const hasFilters = query.trim().length > 0 || classFilter !== "ALL" || statusFilter !== "ALL";

  const setAdmitWithReset = (next: ButtonFeedbackState, ms = 2200) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setAdmitState(next);
    timerRef.current = setTimeout(() => setAdmitState("idle"), ms);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Admission form</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAdmitError(null);
              setAdmitState("loading");
              const res = await admitStudentAction({
                studentCode: stuCode,
                fullName: stuName,
                classId,
                sectionId,
                rollNumber: Number(rollNumber),
                guardianName,
                guardianPhone,
                relationship: "FATHER",
              });
              if (!res.ok) {
                setAdmitError(res.error ?? "Admission failed");
                setAdmitWithReset("error");
                return;
              }
              setStuCode("");
              setStuName("");
              setGuardianName("");
              setGuardianPhone("");
              setRollNumber(String(Number(rollNumber) + 1));
              setAdmitWithReset("added", 2400);
              router.refresh();
            }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input value={stuCode} onChange={(e) => setStuCode(e.target.value)} placeholder="Code (2026-09A-001)" required className={inputClass} />
            <input value={stuName} onChange={(e) => setStuName(e.target.value)} placeholder="Student full name" required className={inputClass} />
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                const secs = classes.find((c) => c.id === e.target.value)?.sections ?? [];
                setSectionId(secs[0]?.id ?? "");
              }}
              required
              className={inputClass}
            >
              <option value="">Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} required className={inputClass}>
              <option value="">Section</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input type="number" min={1} value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="Roll" required className={`${inputClass} font-mono`} />
            <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="Guardian name" required className={inputClass} />
            <input value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} placeholder="Guardian phone" required className={inputClass} />
            <FeedbackButton
              type="submit"
              disabled={!sectionId}
              state={admitState}
              idleLabel="Admit student"
              loadingLabel="Adding..."
              addedLabel="Added"
              errorLabel="Retry"
              icon={<Plus className="h-3.5 w-3.5" />}
            />
          </form>
          {admitError && (
            <div className="text-[12.5px] text-destructive">{admitError}</div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-medium text-foreground">
              Students <span className="ml-1.5 font-mono text-[12px] text-muted-foreground">{filtered.length}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, code, phone..."
                  className="h-8 w-52 rounded-md border border-input bg-background pl-8 pr-2.5 text-[12.5px] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-[12px]"
              >
                <option value="ALL">All classes</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-[12px]"
              >
                <option value="ALL">All status</option>
                <option value="ACTIVE">Active</option>
                <option value="TRANSFERRED">Transferred</option>
                <option value="GRADUATED">Graduated</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="ARCHIVED">Archived</option>
              </select>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setClassFilter("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-input px-2 text-[11.5px] text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="h-3 w-3" /> Clear
                </button>
              )}
            </div>
          </div>
          {filtered.length === 0 ? (
            <div className="px-5 py-6 text-[13px] text-muted-foreground">No students found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border text-[12px] text-muted-foreground">
                    <th className="px-5 py-2.5 font-normal">Code</th>
                    <th className="px-5 py-2.5 font-normal">Student</th>
                    <th className="px-5 py-2.5 font-normal">Class</th>
                    <th className="px-5 py-2.5 font-normal">Roll</th>
                    <th className="px-5 py-2.5 font-normal">Guardian</th>
                    <th className="px-5 py-2.5 font-normal">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/20">
                      <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">{s.studentCode}</td>
                      <td className="px-5 py-3 font-medium text-foreground">{s.fullName}</td>
                      <td className="px-5 py-3 text-muted-foreground">{s.className} — {s.sectionName}</td>
                      <td className="px-5 py-3 font-mono tabular-nums">{String(s.rollNumber).padStart(2, "0")}</td>
                      <td className="px-5 py-3 text-muted-foreground">{s.guardianName} · <span className="font-mono text-[12px]">{s.guardianPhone}</span></td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={s.status}
                            aria-label={`Status for ${s.fullName}`}
                            onChange={async (e) => {
                              const next = e.target.value as "ACTIVE" | "TRANSFERRED" | "GRADUATED" | "SUSPENDED" | "ARCHIVED";
                              const res = await updateStudentStatusAction({ studentId: s.id, status: next });
                              if (res.ok) {
                                setSavedRowId(s.id);
                                setTimeout(() => setSavedRowId((c) => (c === s.id ? null : c)), 1600);
                                router.refresh();
                              }
                            }}
                            className="h-7 rounded-md border border-input bg-background px-2 font-mono text-[11px]"
                          >
                            <option value="ACTIVE">Active</option>
                            <option value="TRANSFERRED">Transferred</option>
                            <option value="GRADUATED">Graduated</option>
                            <option value="SUSPENDED">Suspended</option>
                            <option value="ARCHIVED">Archived</option>
                          </select>
                          {savedRowId === s.id && (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Saved
                            </span>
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
