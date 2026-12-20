"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  createClassAction,
  createSectionAction,
  createSubjectAction,
} from "@/modules/school/actions";
import { createAcademicSessionAction } from "@/modules/school/extended-actions";
import { activateSessionAction, deleteClassAction } from "@/modules/school/crud-actions";

interface SessionRow {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

interface ClassRow {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
  subjects: { id: string; code: string; name: string; maxMarks: number }[];
}

export function AcademicsManager({
  sessions,
  classes,
}: {
  sessions: SessionRow[];
  classes: ClassRow[];
}) {
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [sessName, setSessName] = useState("");
  const [sessStart, setSessStart] = useState("2027-01-01");
  const [sessEnd, setSessEnd] = useState("2027-12-31");

  const [className, setClassName] = useState("");
  const [sectionClassId, setSectionClassId] = useState(classes[0]?.id ?? "");
  const [sectionName, setSectionName] = useState("");
  const [subjectClassId, setSubjectClassId] = useState(classes[0]?.id ?? "");
  const [subjectCode, setSubjectCode] = useState("");
  const [subjectName, setSubjectName] = useState("");

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, okText: string) => {
    setBusy(true);
    setMsg(null);
    const res = await fn();
    setBusy(false);
    setMsg(res.ok ? { type: "ok", text: okText } : { type: "err", text: res.error ?? "Failed" });
    return res.ok;
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-[13px] ${
            msg.type === "ok"
              ? "border-primary/25 bg-brand-soft/60 text-foreground"
              : "border-destructive/25 bg-destructive/5 text-destructive"
          }`}
        >
          {msg.text}
        </div>
      )}

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-[14px] font-medium text-foreground">Academic sessions</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await run(
              () =>
                createAcademicSessionAction({
                  name: sessName,
                  startDate: sessStart,
                  endDate: sessEnd,
                  isActive: false,
                }),
              "Academic session added"
            );
            if (ok) setSessName("");
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-4"
        >
          <input value={sessName} onChange={(e) => setSessName(e.target.value)} placeholder="2027" required className={inputClass} />
          <input type="date" value={sessStart} onChange={(e) => setSessStart(e.target.value)} required className={`${inputClass} font-mono`} />
          <input type="date" value={sessEnd} onChange={(e) => setSessEnd(e.target.value)} required className={`${inputClass} font-mono`} />
          <Button type="submit" disabled={busy} className="h-9">Add session</Button>
        </form>
        <ul className="divide-y divide-border border-t border-border pt-2">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2.5 text-[13px]">
              <div>
                <span className="font-medium text-foreground">{s.name}</span>
                <span className="ml-3 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {s.startDate} → {s.endDate}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={s.isActive ? "Active" : "Draft"} />
                {!s.isActive && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => run(() => activateSessionAction(s.id), "Session activated")}
                  >
                    Activate
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-5">
        <h2 className="text-[14px] font-medium text-foreground">Classes, sections & subjects</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () => createClassAction({ name: className, sortOrder: classes.length }),
                "Class added"
              );
              if (ok) setClassName("");
            }}
            className="flex gap-2"
          >
            <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="Class 9" required className={`${inputClass} flex-1`} />
            <Button type="submit" disabled={busy} size="sm" className="h-9">Add</Button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () => createSectionAction({ classId: sectionClassId, name: sectionName }),
                "Section added"
              );
              if (ok) setSectionName("");
            }}
            className="flex gap-2"
          >
            <select value={sectionClassId} onChange={(e) => setSectionClassId(e.target.value)} required className={`${inputClass} w-28`}>
              <option value="">Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input value={sectionName} onChange={(e) => setSectionName(e.target.value)} placeholder="A" required className={`${inputClass} flex-1`} />
            <Button type="submit" disabled={busy || !classes.length} size="sm" className="h-9">Add</Button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () => createSubjectAction({ classId: subjectClassId, code: subjectCode, name: subjectName }),
                "Subject added"
              );
              if (ok) {
                setSubjectCode("");
                setSubjectName("");
              }
            }}
            className="flex gap-2"
          >
            <select value={subjectClassId} onChange={(e) => setSubjectClassId(e.target.value)} required className={`${inputClass} w-24`}>
              <option value="">Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} placeholder="Code" required className={`${inputClass} w-20`} />
            <input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Subject" required className={`${inputClass} flex-1 min-w-0`} />
            <Button type="submit" disabled={busy || !classes.length} size="sm" className="h-9">Add</Button>
          </form>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-background p-4">
              <div className="flex items-center justify-between">
                <div className="text-[14px] font-medium text-foreground">{c.name}</div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => deleteClassAction(c.id), "Class deleted")}
                  className="text-[11px] text-muted-foreground hover:text-destructive"
                >
                  Delete
                </button>
              </div>
              <div className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                Sections: {c.sections.length ? c.sections.map((s) => s.name).join(", ") : "None"}
              </div>
              <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                Subjects: {c.subjects.length ? c.subjects.map((s) => s.name).join(", ") : "None"}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
