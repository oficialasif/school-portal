"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";

export interface StudentPerformanceRow {
  id: string;
  studentCode: string;
  fullName: string;
  classLabel: string;
  rollNumber: number;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  attendanceRate: string;
  avgGpa: string;
  marks: {
    id: string;
    examName: string;
    examStatus: string;
    subjectName: string;
    obtained: number;
    maxMarks: number;
    grade: string;
    gpa: number;
  }[];
}

function splitClassLabel(label: string): { cls: string; sec: string } {
  const parts = label.split(/\s*[—-]\s*/);
  return {
    cls: (parts[0] ?? label).trim(),
    sec: (parts[1] ?? "").trim(),
  };
}

function parseNumericRate(val: string): number {
  const n = Number.parseFloat(val.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : -1;
}

type SortOption = "roll" | "gpa_desc" | "gpa_asc" | "att_asc" | "name";

export function StudentPerformanceView({
  students,
}: {
  students: StudentPerformanceRow[];
}) {
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [sectionFilter, setSectionFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("roll");
  const [selectedId, setSelectedId] = useState<string>(students[0]?.id ?? "");

  // Inside active student exam table
  const [examFilter, setExamFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      const { cls } = splitClassLabel(s.classLabel);
      if (cls) set.add(cls);
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [students]);

  const sectionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      const { cls, sec } = splitClassLabel(s.classLabel);
      if (classFilter !== "ALL" && cls !== classFilter) continue;
      if (sec) set.add(sec);
    }
    return Array.from(set).sort();
  }, [students, classFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = students.filter((s) => {
      const { cls, sec } = splitClassLabel(s.classLabel);
      if (classFilter !== "ALL" && cls !== classFilter) return false;
      if (sectionFilter !== "ALL" && sec !== sectionFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.classLabel.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "gpa_desc") {
        return parseNumericRate(b.avgGpa) - parseNumericRate(a.avgGpa);
      }
      if (sortBy === "gpa_asc") {
        return parseNumericRate(a.avgGpa) - parseNumericRate(b.avgGpa);
      }
      if (sortBy === "att_asc") {
        return parseNumericRate(a.attendanceRate) - parseNumericRate(b.attendanceRate);
      }
      if (sortBy === "name") {
        return a.fullName.localeCompare(b.fullName);
      }
      return a.rollNumber - b.rollNumber;
    });
  }, [students, query, classFilter, sectionFilter, sortBy]);

  const active =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  const examOptions = useMemo(() => {
    if (!active) return [];
    return Array.from(new Set(active.marks.map((m) => m.examName))).sort();
  }, [active]);

  const subjectOptions = useMemo(() => {
    if (!active) return [];
    const list =
      examFilter === "ALL"
        ? active.marks
        : active.marks.filter((m) => m.examName === examFilter);
    return Array.from(new Set(list.map((m) => m.subjectName))).sort();
  }, [active, examFilter]);

  const filteredMarks = useMemo(() => {
    if (!active) return [];
    return active.marks.filter((m) => {
      if (examFilter !== "ALL" && m.examName !== examFilter) return false;
      if (subjectFilter !== "ALL" && m.subjectName !== subjectFilter) return false;
      return true;
    });
  }, [active, examFilter, subjectFilter]);

  const hasFilters =
    query.trim().length > 0 ||
    classFilter !== "ALL" ||
    sectionFilter !== "ALL" ||
    sortBy !== "roll";

  const clearFilters = () => {
    setQuery("");
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setSortBy("roll");
  };

  const selectClass =
    "h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4">
        {/* Global Filter Bar */}
        <section className="rounded-xl border border-border bg-card p-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-1 text-[12px] font-medium text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filter</span>
            </div>

            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search student, code, class..."
                className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setSectionFilter("ALL");
              }}
              className={selectClass}
            >
              <option value="ALL">All classes</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className={selectClass}
            >
              <option value="ALL">All sections</option>
              {sectionOptions.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className={selectClass}
            >
              <option value="roll">Sort: Roll</option>
              <option value="gpa_desc">Sort: Highest GPA</option>
              <option value="gpa_asc">Sort: Lowest GPA</option>
              <option value="att_asc">Sort: Lowest Attendance</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                aria-label="Clear filters"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-input bg-background px-2.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}

            <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular-nums">
              {filtered.length} / {students.length}
            </span>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Student Picker */}
          <section className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-4">
            <div className="border-b border-border bg-muted/35 px-4 py-2.5 text-[12px] font-semibold text-foreground">
              Students ({filtered.length})
            </div>

            {filtered.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-muted-foreground">
                No students match your filters.
              </div>
            ) : (
              <ul className="max-h-[540px] divide-y divide-border overflow-y-auto">
                {filtered.map((s) => {
                  const isSelected = active?.id === s.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(s.id);
                          setExamFilter("ALL");
                          setSubjectFilter("ALL");
                        }}
                        className={cn(
                          "flex w-full items-center justify-between px-4 py-3 text-left transition-colors cursor-pointer",
                          isSelected
                            ? "bg-brand-soft/70 border-l-2 border-l-primary"
                            : "hover:bg-muted/60"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-foreground">
                            {s.fullName}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground">
                            Roll {String(s.rollNumber).padStart(2, "0")} · {s.classLabel}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-mono text-[12px] font-semibold text-primary tabular-nums">
                            {s.avgGpa}
                          </div>
                          <div className="font-mono text-[10px] text-muted-foreground tabular-nums">
                            {s.attendanceRate}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Right: Detailed attendance + marks + GPA */}
          <section className="space-y-6 lg:col-span-8">
            <AnimatePresence mode="wait">
              {!active ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-xl border border-border bg-card px-5 py-10 text-center text-[13px] text-muted-foreground"
                >
                  Select a student to inspect attendance, results, and performance.
                </motion.div>
              ) : (
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-6"
                >
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="text-[20px] font-bold tracking-tight text-foreground">
                          {active.fullName}
                        </h2>
                        <p className="mt-0.5 font-mono text-[12px] text-muted-foreground">
                          {active.studentCode} · {active.classLabel} · Roll{" "}
                          {String(active.rollNumber).padStart(2, "0")}
                        </p>
                      </div>
                      <StatusBadge label={`GPA ${active.avgGpa}`} />
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg bg-muted/60 px-3.5 py-3">
                        <div className="text-[11px] text-muted-foreground">Attendance</div>
                        <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-foreground">
                          {active.attendanceRate}
                        </div>
                      </div>
                      <div className="rounded-lg bg-muted/60 px-3.5 py-3">
                        <div className="text-[11px] text-muted-foreground">Present</div>
                        <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-foreground">
                          {active.presentDays}
                        </div>
                      </div>
                      <div className="rounded-lg bg-muted/60 px-3.5 py-3">
                        <div className="text-[11px] text-muted-foreground">Late</div>
                        <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-foreground">
                          {active.lateDays}
                        </div>
                      </div>
                      <div className="rounded-lg bg-muted/60 px-3.5 py-3">
                        <div className="text-[11px] text-muted-foreground">Absent</div>
                        <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-foreground">
                          {active.absentDays}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[14px] font-semibold text-foreground">
                          Exam results &amp; subject performance
                        </h3>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {filteredMarks.length}
                        </span>
                      </div>

                      {active.marks.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={examFilter}
                            onChange={(e) => {
                              setExamFilter(e.target.value);
                              setSubjectFilter("ALL");
                            }}
                            className="h-8 rounded-lg border border-input bg-background px-2 text-[11.5px] text-foreground"
                          >
                            <option value="ALL">All exams</option>
                            {examOptions.map((ex) => (
                              <option key={ex} value={ex}>
                                {ex}
                              </option>
                            ))}
                          </select>

                          <select
                            value={subjectFilter}
                            onChange={(e) => setSubjectFilter(e.target.value)}
                            className="h-8 rounded-lg border border-input bg-background px-2 text-[11.5px] text-foreground"
                          >
                            <option value="ALL">All subjects</option>
                            {subjectOptions.map((sub) => (
                              <option key={sub} value={sub}>
                                {sub}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {filteredMarks.length === 0 ? (
                      <div className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                        {active.marks.length === 0
                          ? "No exam marks recorded for this student yet."
                          : "No marks match the selected exam/subject filter."}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                          <thead>
                            <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                              <th className="px-5 py-2.5 font-normal">Subject</th>
                              <th className="px-5 py-2.5 font-normal">Exam</th>
                              <th className="px-5 py-2.5 font-normal">Status</th>
                              <th className="px-5 py-2.5 text-right font-normal">Marks</th>
                              <th className="px-5 py-2.5 text-right font-normal">Grade</th>
                              <th className="px-5 py-2.5 text-right font-normal">GPA</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {filteredMarks.map((m) => (
                              <tr key={m.id} className="hover:bg-muted/25">
                                <td className="px-5 py-3 font-medium text-foreground">
                                  {m.subjectName}
                                </td>
                                <td className="px-5 py-3 text-muted-foreground">
                                  {m.examName}
                                </td>
                                <td className="px-5 py-3">
                                  <StatusBadge label={m.examStatus} />
                                </td>
                                <td className="px-5 py-3 text-right font-mono tabular-nums text-foreground">
                                  {m.obtained}/{m.maxMarks}
                                </td>
                                <td className="px-5 py-3 text-right font-mono text-foreground">
                                  {m.grade}
                                </td>
                                <td className="px-5 py-3 text-right font-mono tabular-nums text-muted-foreground">
                                  {m.gpa.toFixed(2)}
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
          </section>
        </div>
      </div>
    </MotionConfig>
  );
}
