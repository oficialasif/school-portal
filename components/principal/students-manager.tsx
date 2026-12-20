"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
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
  const [query, setQuery] = useState("");
  const [stuCode, setStuCode] = useState("");
  const [stuName, setStuName] = useState("");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const sections = classes.find((c) => c.id === classId)?.sections ?? [];
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? "");
  const [rollNumber, setRollNumber] = useState(String(students.length + 1));
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const filtered = students.filter(
    (s) =>
      s.fullName.toLowerCase().includes(query.toLowerCase()) ||
      s.studentCode.toLowerCase().includes(query.toLowerCase()) ||
      s.guardianPhone.includes(query)
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-[14px] font-medium text-foreground">Admission form</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMsg(null);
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
            setBusy(false);
            if (!res.ok) {
              setMsg({ type: "err", text: res.error ?? "Admission failed" });
              return;
            }
            setStuCode("");
            setStuName("");
            setGuardianName("");
            setGuardianPhone("");
            setRollNumber(String(Number(rollNumber) + 1));
            setMsg({ type: "ok", text: "Student admitted & guardian linked" });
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
          <Button type="submit" disabled={busy || !sectionId} className="h-9">
            {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            Admit student
          </Button>
        </form>
        {msg && (
          <div className={`text-[13px] ${msg.type === "ok" ? "text-primary" : "text-destructive"}`}>
            {msg.text}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">
            Students <span className="ml-1.5 font-mono text-[12px] text-muted-foreground">{filtered.length}</span>
          </h2>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="h-8 w-48 rounded-md border border-input bg-background px-2.5 text-[13px] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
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
                  <tr key={s.id}>
                    <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">{s.studentCode}</td>
                    <td className="px-5 py-3 font-medium text-foreground">{s.fullName}</td>
                    <td className="px-5 py-3 text-muted-foreground">{s.className} — {s.sectionName}</td>
                    <td className="px-5 py-3 font-mono tabular-nums">{String(s.rollNumber).padStart(2, "0")}</td>
                    <td className="px-5 py-3 text-muted-foreground">{s.guardianName} · <span className="font-mono text-[12px]">{s.guardianPhone}</span></td>
                    <td className="px-5 py-3">
                      <select
                        value={s.status}
                        aria-label={`Status for ${s.fullName}`}
                        onChange={async (e) => {
                          const next = e.target.value as "ACTIVE" | "TRANSFERRED" | "GRADUATED" | "SUSPENDED" | "ARCHIVED";
                          const res = await updateStudentStatusAction({ studentId: s.id, status: next });
                          setMsg(res.ok ? { type: "ok", text: "Student status updated" } : { type: "err", text: res.error ?? "Failed" });
                        }}
                        className="h-7 rounded-md border border-input bg-background px-2 font-mono text-[11px]"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="TRANSFERRED">Transferred</option>
                        <option value="GRADUATED">Graduated</option>
                        <option value="SUSPENDED">Suspended</option>
                        <option value="ARCHIVED">Archived</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
