"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Search } from "lucide-react";

export interface ScheduleItem {
  id: string;
  teacherId: string | null;
  teacherName: string;
  dayOfWeek: string;
  timeRange: string;
  subjectName: string;
  classLabel: string;
  room: string | null;
}

export function TeacherSchedulesView({
  teachers,
  schedules,
}: {
  teachers: { id: string; name: string; designation: string }[];
  schedules: ScheduleItem[];
}) {
  const [selectedTeacher, setSelectedTeacher] = useState<string>("ALL");
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schedules.filter((s) => {
      if (selectedTeacher !== "ALL" && s.teacherId !== selectedTeacher) return false;
      if (selectedDay !== "ALL" && s.dayOfWeek !== selectedDay) return false;
      if (!q) return true;
      return (
        s.teacherName.toLowerCase().includes(q) ||
        s.subjectName.toLowerCase().includes(q) ||
        s.classLabel.toLowerCase().includes(q) ||
        (s.room ?? "").toLowerCase().includes(q)
      );
    });
  }, [schedules, selectedTeacher, selectedDay, query]);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <h2 className="text-[14px] font-semibold text-foreground">
            Weekly teacher schedules
          </h2>
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <option value="ALL">All teachers</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <option value="ALL">All days</option>
            <option value="Sunday">Sunday</option>
            <option value="Monday">Monday</option>
            <option value="Tuesday">Tuesday</option>
            <option value="Wednesday">Wednesday</option>
            <option value="Thursday">Thursday</option>
          </select>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search subject, room..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-8 text-center text-[13px] text-muted-foreground">
          No timetable entries found for this filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                <th className="px-5 py-2.5 font-normal">Day</th>
                <th className="px-5 py-2.5 font-normal">Time</th>
                <th className="px-5 py-2.5 font-normal">Teacher</th>
                <th className="px-5 py-2.5 font-normal">Class &amp; Section</th>
                <th className="px-5 py-2.5 font-normal">Subject</th>
                <th className="px-5 py-2.5 text-right font-normal">Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-medium text-foreground">{s.dayOfWeek}</td>
                  <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground tabular-nums">
                    {s.timeRange}
                  </td>
                  <td className="px-5 py-3 text-foreground">{s.teacherName}</td>
                  <td className="px-5 py-3 text-muted-foreground">{s.classLabel}</td>
                  <td className="px-5 py-3 font-medium text-foreground">{s.subjectName}</td>
                  <td className="px-5 py-3 text-right font-mono text-[12px] text-muted-foreground">
                    {s.room ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
