"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createStaffAction } from "@/modules/people/actions";
import { createTeacherAssignmentAction } from "@/modules/school/extended-actions";
import { deleteTeacherAssignmentAction } from "@/modules/people/crud-actions";

interface StaffRow {
  id: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  phone: string | null;
}

interface ClassOpt {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
}

interface AssignmentRow {
  id: string;
  staffName: string;
  className: string;
  sectionName: string;
  subjectName: string;
}

export function StaffManager({
  staff,
  classes,
  assignments,
}: {
  staff: StaffRow[];
  classes: ClassOpt[];
  assignments: AssignmentRow[];
}) {
  const [empCode, setEmpCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("Assistant Teacher");
  const [phone, setPhone] = useState("");

  const [staffId, setStaffId] = useState(staff[0]?.id ?? "");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const [sectionId, setSectionId] = useState(cls?.sections[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState(cls?.subjects[0]?.id ?? "");

  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-lg border border-primary/25 bg-brand-soft/60 px-4 py-2.5 text-[13px] text-foreground">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Add staff</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const res = await createStaffAction({ employeeCode: empCode, fullName, designation, phone });
              setBusy(false);
              if (res.ok) {
                setEmpCode("");
                setFullName("");
                setPhone("");
                setMsg("Staff member added");
              } else {
                setMsg(res.error ?? "Failed");
              }
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            <input value={empCode} onChange={(e) => setEmpCode(e.target.value)} placeholder="EMP-001" required className={inputClass} />
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" required className={inputClass} />
            <input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation" required className={inputClass} />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className={inputClass} />
            <Button type="submit" disabled={busy} className="sm:col-span-2 h-9">Add staff</Button>
          </form>

          {staff.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              {staff.map((st) => (
                <li key={st.id} className="flex items-center justify-between py-2.5 text-[13px]">
                  <div>
                    <div className="font-medium text-foreground">{st.fullName}</div>
                    <div className="text-[12px] text-muted-foreground">{st.designation}</div>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">{st.employeeCode}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Teacher assignments</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const res = await createTeacherAssignmentAction({
                staffId,
                classId,
                sectionId,
                subjectId,
              });
              setBusy(false);
              setMsg(res.ok ? "Teacher assigned" : res.error ?? "Failed");
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            <select value={staffId} onChange={(e) => setStaffId(e.target.value)} required className={inputClass}>
              <option value="">Teacher</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                const next = classes.find((c) => c.id === e.target.value);
                setSectionId(next?.sections[0]?.id ?? "");
                setSubjectId(next?.subjects[0]?.id ?? "");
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
              {(cls?.sections ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputClass}>
              <option value="">Subject (optional)</option>
              {(cls?.subjects ?? []).map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
            <Button type="submit" disabled={busy || !staffId || !sectionId} className="sm:col-span-2 h-9">
              Assign teacher
            </Button>
          </form>

          {assignments.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              {assignments.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2.5 text-[13px]">
                  <span className="font-medium text-foreground">{a.staffName}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[12px] text-muted-foreground">
                      {a.className} — {a.sectionName} · {a.subjectName}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        await deleteTeacherAssignmentAction(a.id);
                        setBusy(false);
                        setMsg("Assignment removed");
                      }}
                      className="text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
