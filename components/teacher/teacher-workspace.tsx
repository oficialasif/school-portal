"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { submitAttendanceAction } from "@/modules/attendance/actions";
import { saveMarkAction } from "@/modules/exams/actions";
import { cn } from "@/lib/utils";

type AttStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

const OPTIONS: { value: AttStatus; short: string; activeClass: string }[] = [
  { value: "PRESENT", short: "P", activeClass: "bg-primary text-primary-foreground border-primary" },
  { value: "ABSENT", short: "A", activeClass: "bg-red-600 text-white border-red-600" },
  { value: "LATE", short: "L", activeClass: "bg-amber-600 text-white border-amber-600" },
  { value: "EXCUSED", short: "E", activeClass: "bg-brand-deep text-white border-brand-deep" },
];

interface SectionData {
  id: string;
  classId: string;
  label: string;
  enrollments: {
    id: string;
    rollNumber: number;
    studentName: string;
    studentCode: string;
  }[];
  subjects: { id: string; name: string; maxMarks: number }[];
  exams: { id: string; name: string; status: string }[];
}

export function TeacherWorkspace({
  sections,
  todayDate,
}: {
  sections: SectionData[];
  todayDate: string;
}) {
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? "");
  const [date, setDate] = useState(todayDate);
  const section = sections.find((s) => s.id === sectionId) ?? sections[0];

  const [statuses, setStatuses] = useState<Record<string, AttStatus>>({});
  const [savingAtt, setSavingAtt] = useState(false);
  const [attMsg, setAttMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [examId, setExamId] = useState(section?.exams[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState(section?.subjects[0]?.id ?? "");
  const [markInputs, setMarkInputs] = useState<Record<string, string>>({});
  const [markMsg, setMarkMsg] = useState<string | null>(null);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring";

  if (!section) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-[14px] text-muted-foreground">
        No classes or sections configured yet. Ask the Principal to add them first.
      </div>
    );
  }

  const getStatus = (enrId: string): AttStatus => statuses[enrId] ?? "PRESENT";

  const handleSubmitAttendance = async () => {
    setSavingAtt(true);
    setAttMsg(null);
    const res = await submitAttendanceAction({
      classId: section.classId,
      sectionId: section.id,
      date,
      entries: section.enrollments.map((enr) => ({
        enrollmentId: enr.id,
        status: getStatus(enr.id),
      })),
    });
    setSavingAtt(false);
    if (!res.ok) {
      setAttMsg({ type: "err", text: res.error ?? "Failed to submit" });
      return;
    }
    setAttMsg({ type: "ok", text: "Attendance saved to database" });
  };

  const handleSaveMark = async (enrollmentId: string) => {
    const raw = markInputs[enrollmentId];
    if (raw === undefined || raw === "") return;
    const obtained = Number(raw);
    const res = await saveMarkAction({
      examId,
      enrollmentId,
      subjectId,
      obtained,
    });
    if (!res.ok) {
      setMarkMsg(res.error ?? "Failed to save mark");
      return;
    }
    setMarkMsg(`Saved (${res.grade} · GPA ${res.gpa?.toFixed(2)})`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={section.id}
            onChange={(e) => {
              const next = sections.find((s) => s.id === e.target.value);
              setSectionId(e.target.value);
              setExamId(next?.exams[0]?.id ?? "");
              setSubjectId(next?.subjects[0]?.id ?? "");
              setAttMsg(null);
            }}
            className={inputClass}
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </div>

        <Button
          onClick={handleSubmitAttendance}
          disabled={savingAtt || section.enrollments.length === 0}
        >
          {savingAtt && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          Submit attendance
        </Button>
      </div>

      {attMsg && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-[13px] ${
            attMsg.type === "ok"
              ? "border-primary/25 bg-brand-soft/60 text-foreground"
              : "border-destructive/25 bg-destructive/5 text-destructive"
          }`}
        >
          {attMsg.type === "ok" && <Check className="h-4 w-4 text-primary" />}
          {attMsg.text}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Attendance roster</h2>
          <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
            {section.enrollments.length} students
          </span>
        </div>

        {section.enrollments.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">
            No students enrolled in this section yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[12px] text-muted-foreground">
                  <th className="px-5 py-2.5 font-normal">Roll</th>
                  <th className="px-5 py-2.5 font-normal">Student</th>
                  <th className="px-5 py-2.5 font-normal">Code</th>
                  <th className="px-5 py-2.5 text-right font-normal">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {section.enrollments.map((enr) => (
                  <tr key={enr.id} className="hover:bg-muted/35">
                    <td className="px-5 py-3 font-mono font-medium tabular-nums">
                      {String(enr.rollNumber).padStart(2, "0")}
                    </td>
                    <td className="px-5 py-3 font-medium text-foreground">
                      {enr.studentName}
                    </td>
                    <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">
                      {enr.studentCode}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1.5">
                        {OPTIONS.map((opt) => {
                          const isActive = getStatus(enr.id) === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                setStatuses((prev) => ({ ...prev, [enr.id]: opt.value }))
                              }
                              aria-pressed={isActive}
                              className={cn(
                                "h-8 w-8 rounded-md border font-mono text-[12px] font-medium transition-colors",
                                isActive
                                  ? opt.activeClass
                                  : "border-border bg-background text-muted-foreground hover:bg-muted"
                              )}
                            >
                              {opt.short}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="marks" className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[14px] font-medium text-foreground">Marks entry</h2>
          <div className="flex flex-wrap items-center gap-2">
            <select value={examId} onChange={(e) => setExamId(e.target.value)} className={inputClass}>
              <option value="">Select exam</option>
              {section.exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </select>
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputClass}>
              <option value="">Select subject</option>
              {section.subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name} (/{sub.maxMarks})</option>
              ))}
            </select>
          </div>
        </div>

        {markMsg && (
          <div className="font-mono text-[12px] text-primary">{markMsg}</div>
        )}

        {!examId || !subjectId || section.enrollments.length === 0 ? (
          <div className="text-[13px] text-muted-foreground">
            Create an exam, subject, and enroll students from the Principal portal first.
          </div>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {section.enrollments.map((enr) => (
              <li key={enr.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                <div>
                  <span className="mr-3 font-mono text-[12px] text-muted-foreground tabular-nums">
                    {String(enr.rollNumber).padStart(2, "0")}
                  </span>
                  <span className="font-medium text-foreground">{enr.studentName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={section.subjects.find((s) => s.id === subjectId)?.maxMarks ?? 100}
                    placeholder="Marks"
                    value={markInputs[enr.id] ?? ""}
                    onChange={(e) =>
                      setMarkInputs((prev) => ({ ...prev, [enr.id]: e.target.value }))
                    }
                    className={`${inputClass} w-24 font-mono tabular-nums`}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSaveMark(enr.id)}
                  >
                    Save
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
