"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  createHomeworkAction,
  createTimetableEntryAction,
  deleteHomeworkAction,
  deleteTimetableEntryAction,
} from "@/modules/timetable/actions";

interface SectionOpt {
  id: string;
  classId: string;
  label: string;
  subjects: { id: string; name: string }[];
}

interface HomeworkRow {
  id: string;
  title: string;
  subject: string;
  section: string;
  dueDate: string;
}

interface TimetableRow {
  id: string;
  dayOfWeek: string;
  timeRange: string;
  subject: string;
  section: string;
  room: string | null;
}

export function HomeworkRoutineWorkspace({
  sections,
  homeworks,
  timetables,
  defaultDate,
}: {
  sections: SectionOpt[];
  homeworks: HomeworkRow[];
  timetables: TimetableRow[];
  defaultDate: string;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [hwSectionId, setHwSectionId] = useState(sections[0]?.id ?? "");
  const hwSection = sections.find((s) => s.id === hwSectionId) ?? sections[0];
  const [hwSubjectId, setHwSubjectId] = useState(hwSection?.subjects[0]?.id ?? "");
  const [hwTitle, setHwTitle] = useState("");
  const [hwDue, setHwDue] = useState(defaultDate);

  const [ttSectionId, setTtSectionId] = useState(sections[0]?.id ?? "");
  const ttSection = sections.find((s) => s.id === ttSectionId) ?? sections[0];
  const [ttSubjectId, setTtSubjectId] = useState(ttSection?.subjects[0]?.id ?? "");
  const [day, setDay] = useState("Sunday");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:45");
  const [room, setRoom] = useState("");

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  if (!sections.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
        Add classes, sections, and subjects from the Principal portal first.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {msg && (
        <div className="rounded-lg border border-primary/25 bg-brand-soft/60 px-4 py-2.5 text-[13px] text-foreground">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Publish homework</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!hwSection) return;
              setBusy(true);
              const res = await createHomeworkAction({
                classId: hwSection.classId,
                sectionId: hwSection.id,
                subjectId: hwSubjectId,
                title: hwTitle,
                dueDate: hwDue,
              });
              setBusy(false);
              if (res.ok) {
                setHwTitle("");
                setMsg("Homework published");
              } else {
                setMsg(res.error ?? "Failed");
              }
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            <select
              value={hwSectionId}
              onChange={(e) => {
                setHwSectionId(e.target.value);
                const next = sections.find((s) => s.id === e.target.value);
                setHwSubjectId(next?.subjects[0]?.id ?? "");
              }}
              className={inputClass}
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <select value={hwSubjectId} onChange={(e) => setHwSubjectId(e.target.value)} className={inputClass}>
              <option value="">Subject</option>
              {(hwSection?.subjects ?? []).map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
            <input value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="Exercise title" required className={`${inputClass} sm:col-span-2`} />
            <input type="date" value={hwDue} onChange={(e) => setHwDue(e.target.value)} required className={`${inputClass} font-mono`} />
            <Button type="submit" disabled={busy || !hwSubjectId} className="h-9">Publish</Button>
          </form>

          {homeworks.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              {homeworks.map((h) => (
                <li key={h.id} className="flex items-center justify-between py-2.5 text-[13px]">
                  <div>
                    <div className="font-medium text-foreground">{h.title}</div>
                    <div className="text-[12px] text-muted-foreground">{h.section} · {h.subject}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{h.dueDate}</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        await deleteHomeworkAction(h.id);
                        setBusy(false);
                        setMsg("Homework deleted");
                      }}
                      className="text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Class routine</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!ttSection) return;
              setBusy(true);
              const res = await createTimetableEntryAction({
                classId: ttSection.classId,
                sectionId: ttSection.id,
                subjectId: ttSubjectId,
                dayOfWeek: day,
                startTime,
                endTime,
                room,
              });
              setBusy(false);
              if (res.ok) {
                setRoom("");
                setMsg("Routine entry added");
              } else {
                setMsg(res.error ?? "Failed");
              }
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            <select
              value={ttSectionId}
              onChange={(e) => {
                setTtSectionId(e.target.value);
                const next = sections.find((s) => s.id === e.target.value);
                setTtSubjectId(next?.subjects[0]?.id ?? "");
              }}
              className={inputClass}
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <select value={ttSubjectId} onChange={(e) => setTtSubjectId(e.target.value)} className={inputClass}>
              <option value="">Subject</option>
              {(ttSection?.subjects ?? []).map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
            <select value={day} onChange={(e) => setDay(e.target.value)} className={inputClass}>
              {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room (204)" className={inputClass} />
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className={`${inputClass} font-mono`} />
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required className={`${inputClass} font-mono`} />
            <Button type="submit" disabled={busy || !ttSubjectId} className="sm:col-span-2 h-9">Add slot</Button>
          </form>

          {timetables.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              {timetables.map((t) => (
                <li key={t.id} className="flex items-center justify-between py-2 text-[13px]">
                  <div>
                    <div className="font-medium text-foreground">{t.subject}</div>
                    <div className="text-[12px] text-muted-foreground">{t.section} · {t.dayOfWeek}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {t.timeRange}{t.room ? ` · ${t.room}` : ""}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        await deleteTimetableEntryAction(t.id);
                        setBusy(false);
                        setMsg("Slot deleted");
                      }}
                      className="text-[11px] text-muted-foreground hover:text-destructive"
                    >
                      Delete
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
