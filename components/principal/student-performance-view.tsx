"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";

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

export function StudentPerformanceView({
  students,
}: {
  students: StudentPerformanceRow[];
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(students[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.classLabel.toLowerCase().includes(q)
    );
  }, [students, query]);

  const active =
    filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Searchable student picker */}
      <section className="overflow-hidden rounded-xl border border-border bg-card lg:col-span-4">
        <div className="border-b border-border p-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student, code, class..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-4 py-8 text-center text-[13px] text-muted-foreground">
            No students found.
          </div>
        ) : (
          <ul className="max-h-[520px] divide-y divide-border overflow-y-auto">
            {filtered.map((s) => {
              const isSelected = active?.id === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors ${
                      isSelected ? "bg-accent" : "hover:bg-muted/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-foreground">
                        {s.fullName}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {s.studentCode} · {s.classLabel}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[12px] font-semibold text-primary tabular-nums">
                      {s.avgGpa}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Right: Detailed attendance + marks + GPA */}
      <section className="space-y-6 lg:col-span-8">
        {!active ? (
          <div className="rounded-xl border border-border bg-card px-5 py-10 text-center text-[13px] text-muted-foreground">
            Select a student to inspect attendance, results, and performance.
          </div>
        ) : (
          <>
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
              <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                <h3 className="text-[14px] font-semibold text-foreground">
                  Exam results &amp; subject performance
                </h3>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {active.marks.length} entries
                </span>
              </div>

              {active.marks.length === 0 ? (
                <div className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                  No exam marks recorded for this student yet.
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
                      {active.marks.map((m) => (
                        <tr key={m.id}>
                          <td className="px-5 py-3 font-medium text-foreground">
                            {m.subjectName}
                          </td>
                          <td className="px-5 py-3 text-muted-foreground">{m.examName}</td>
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
          </>
        )}
      </section>
    </div>
  );
}
