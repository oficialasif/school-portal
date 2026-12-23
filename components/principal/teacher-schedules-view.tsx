"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coffee,
  LayoutGrid,
  List,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Search,
  Sparkles,
  Star,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import {
  COLLEGE_SHIFT,
  PRIMARY_EARLY_SHIFT,
  PRIMARY_UPPER_SHIFT,
  SECONDARY_SHIFT,
  TEACHER_DAILY_MAX,
  TEACHER_DAILY_MIN_TARGET,
  getShiftForClass,
} from "@/lib/timetable/generator";
import {
  createTimetableEntryAction,
  deleteTimetableEntryAction,
} from "@/modules/timetable/actions";
import {
  generateLevelRoutineAction,
  updateTimetableEntryAction,
} from "@/modules/timetable/routine-actions";
import type { EducationLevel } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

export interface ScheduleItem {
  id: string;
  teacherId: string | null;
  teacherName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  classId: string;
  classLevel: EducationLevel;
  sectionId: string;
  classLabel: string;
  room: string | null;
}

export interface ClassMeta {
  id: string;
  name: string;
  level: EducationLevel;
  sections: { id: string; name: string }[];
  subjects: { id: string; code: string; name: string }[];
}

export interface AssignmentItem {
  id: string;
  staffId: string;
  staffName: string;
  classId: string;
  className: string;
  sectionName: string;
  subjectCode: string | null;
  subjectName: string;
  isClassTeacher: boolean;
}

type ViewMode = "grid" | "teacher" | "table";
type LevelTab = "ALL" | EducationLevel;

const WEEK_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
] as const;

const DAY_ORDER = new Map<string, number>(
  WEEK_DAYS.map((day, idx) => [day.toLowerCase(), idx])
);

const DAY_SHORT: Record<string, string> = {
  Sunday: "Sun",
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
};

const LEVEL_INFO: Record<
  EducationLevel,
  { label: string; short: string; shiftHint: string; sectionsHint: string }
> = {
  PRIMARY: {
    label: "Primary (Class 1–5)",
    short: "Primary",
    shiftHint: `${PRIMARY_EARLY_SHIFT.hoursLabel} (1–3) · ${PRIMARY_UPPER_SHIFT.hoursLabel} (4–5, 30m break)`,
    sectionsHint: "Section A only",
  },
  SECONDARY: {
    label: "Secondary (Class 6–10)",
    short: "Secondary",
    shiftHint: `${SECONDARY_SHIFT.hoursLabel} · 45m break (12:15–13:00)`,
    sectionsHint: "Sections A & B (6–8)",
  },
  HIGHER_SECONDARY: {
    label: "College / HSC (Class 11–12)",
    short: "College",
    shiftHint: `${COLLEGE_SHIFT.hoursLabel} · 30m break (11:45–12:15)`,
    sectionsHint: "Sections A, B & C",
  },
};

function normalizeDay(day: string): string {
  const match = WEEK_DAYS.find((d) => d.toLowerCase() === day.trim().toLowerCase());
  return match ?? day;
}

interface GenerationSummary {
  level: EducationLevel;
  createdCount: number;
  unfilledCount: number;
  teacherCount: number;
  minTeacherDaily: number;
  maxTeacherDaily: number;
  warnings: string[];
}

export function TeacherSchedulesView({
  teachers,
  classes,
  schedules,
  assignments,
}: {
  teachers: { id: string; name: string; designation: string }[];
  classes: ClassMeta[];
  schedules: ScheduleItem[];
  assignments: AssignmentItem[];
}) {
  const router = useRouter();

  // Filters & view state
  const [levelTab, setLevelTab] = useState<LevelTab>("ALL");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedTeacher, setSelectedTeacher] = useState<string>("ALL");
  const [selectedClass, setSelectedClass] = useState<string>("ALL");
  const [selectedDay, setSelectedDay] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  // Generator panel state
  const [showGenerator, setShowGenerator] = useState(false);
  const [genLevel, setGenLevel] = useState<EducationLevel>("SECONDARY");
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [genState, setGenState] = useState<ButtonFeedbackState>("idle");
  const [genError, setGenError] = useState<string | null>(null);
  const [genSummary, setGenSummary] = useState<GenerationSummary | null>(null);
  const genTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Create / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formClassId, setFormClassId] = useState(classes[0]?.id ?? "");
  const [formSectionId, setFormSectionId] = useState(
    classes[0]?.sections[0]?.id ?? ""
  );
  const [formSubjectId, setFormSubjectId] = useState(
    classes[0]?.subjects[0]?.id ?? ""
  );
  const [formStaffId, setFormStaffId] = useState(teachers[0]?.id ?? "");
  const [formDay, setFormDay] = useState<string>("Sunday");
  const [formStart, setFormStart] = useState("10:00");
  const [formEnd, setFormEnd] = useState("10:45");
  const [formRoom, setFormRoom] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<ButtonFeedbackState>("idle");
  const [delState, setDelState] = useState<ButtonFeedbackState>("idle");

  const formClassObj = classes.find((c) => c.id === formClassId) ?? classes[0];
  const formShift = formClassObj
    ? getShiftForClass(formClassObj.name, formClassObj.level)
    : SECONDARY_SHIFT;

  const visibleClasses = useMemo(() => {
    if (levelTab === "ALL") return classes;
    return classes.filter((c) => c.level === levelTab);
  }, [classes, levelTab]);

  const activeWeekDays = useMemo(() => {
    const base = [...WEEK_DAYS];
    return selectedDay === "ALL"
      ? base
      : base.filter((d) => d.toLowerCase() === selectedDay.toLowerCase());
  }, [selectedDay]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schedules
      .filter((s) => {
        if (levelTab !== "ALL" && s.classLevel !== levelTab) return false;
        if (selectedTeacher !== "ALL" && s.teacherId !== selectedTeacher) return false;
        if (selectedClass !== "ALL" && s.classId !== selectedClass) return false;
        if (
          selectedDay !== "ALL" &&
          s.dayOfWeek.toLowerCase() !== selectedDay.toLowerCase()
        )
          return false;
        if (!q) return true;
        return (
          s.teacherName.toLowerCase().includes(q) ||
          s.subjectName.toLowerCase().includes(q) ||
          s.subjectCode.toLowerCase().includes(q) ||
          s.classLabel.toLowerCase().includes(q) ||
          (s.room ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const da = DAY_ORDER.get(a.dayOfWeek.toLowerCase()) ?? 99;
        const db = DAY_ORDER.get(b.dayOfWeek.toLowerCase()) ?? 99;
        if (da !== db) return da - db;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [schedules, levelTab, selectedTeacher, selectedClass, selectedDay, query]);

  const byDay = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const day of activeWeekDays) map.set(day, []);
    for (const item of filtered) {
      const key = normalizeDay(item.dayOfWeek);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return map;
  }, [filtered, activeWeekDays]);

  const teacherCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers
      .filter((t) => {
        if (selectedTeacher !== "ALL" && t.id !== selectedTeacher) return false;
        const tSchedules = filtered.filter((s) => s.teacherId === t.id);
        const tAssignments = assignments.filter((a) => {
          if (a.staffId !== t.id) return false;
          if (selectedClass !== "ALL" && a.classId !== selectedClass) return false;
          return true;
        });
        if (q) {
          const matchesName =
            t.name.toLowerCase().includes(q) ||
            t.designation.toLowerCase().includes(q);
          if (!matchesName && tSchedules.length === 0) return false;
        }
        return tSchedules.length > 0 || tAssignments.length > 0 || selectedTeacher === t.id;
      })
      .map((t) => {
        const periods = filtered.filter((s) => s.teacherId === t.id);
        const mapped = assignments.filter((a) => {
          if (a.staffId !== t.id) return false;
          if (selectedClass !== "ALL" && a.classId !== selectedClass) return false;
          return true;
        });
        return {
          ...t,
          periods,
          assignments: mapped,
          weeklyCount: schedules.filter((s) => s.teacherId === t.id).length,
        };
      })
      .sort((a, b) => b.periods.length - a.periods.length || a.name.localeCompare(b.name));
  }, [teachers, filtered, assignments, schedules, selectedTeacher, selectedClass, query]);

  // Count how many classes each teacher already has on the selected editor day
  const teacherLoadForFormDay = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of schedules) {
      if (editingId && s.id === editingId) continue;
      if (
        s.teacherId &&
        s.dayOfWeek.toLowerCase() === formDay.toLowerCase()
      ) {
        counts.set(s.teacherId, (counts.get(s.teacherId) ?? 0) + 1);
      }
    }
    return counts;
  }, [schedules, formDay, editingId]);

  const hasActiveFilters =
    selectedTeacher !== "ALL" ||
    selectedClass !== "ALL" ||
    selectedDay !== "ALL" ||
    query.trim().length > 0;

  const clearFilters = () => {
    setSelectedTeacher("ALL");
    setSelectedClass("ALL");
    setSelectedDay("ALL");
    setQuery("");
  };

  const openCreateModal = (presetDay?: string) => {
    const targetCls = visibleClasses[0] ?? classes[0];
    const shift = targetCls
      ? getShiftForClass(targetCls.name, targetCls.level)
      : SECONDARY_SHIFT;
    setEditingId(null);
    setFormClassId(targetCls?.id ?? "");
    setFormSectionId(targetCls?.sections[0]?.id ?? "");
    setFormSubjectId(targetCls?.subjects[0]?.id ?? "");
    setFormStaffId(teachers[0]?.id ?? "");
    setFormDay(presetDay ?? (selectedDay !== "ALL" ? selectedDay : "Sunday"));
    setFormStart(shift.periods[0].startTime);
    setFormEnd(shift.periods[0].endTime);
    setFormRoom("");
    setFormError(null);
    setSaveState("idle");
    setDelState("idle");
    setEditorOpen(true);
  };

  const openEditModal = (slot: ScheduleItem) => {
    setEditingId(slot.id);
    setFormClassId(slot.classId);
    setFormSectionId(slot.sectionId);
    setFormSubjectId(slot.subjectId);
    setFormStaffId(slot.teacherId ?? "");
    setFormDay(normalizeDay(slot.dayOfWeek));
    setFormStart(slot.startTime);
    setFormEnd(slot.endTime);
    setFormRoom(slot.room ?? "");
    setFormError(null);
    setSaveState("idle");
    setDelState("idle");
    setEditorOpen(true);
  };

  const handleGenerate = async () => {
    setGenError(null);
    setGenSummary(null);
    setGenState("loading");
    if (genTimer.current) clearTimeout(genTimer.current);

    const res = await generateLevelRoutineAction({
      level: genLevel,
      replaceExisting,
    });

    if (!res.ok) {
      setGenError(res.error ?? "Failed to generate routine");
      setGenState("error");
      genTimer.current = setTimeout(() => setGenState("idle"), 2400);
      return;
    }

    setGenSummary({
      level: genLevel,
      createdCount: res.createdCount,
      unfilledCount: res.unfilledCount,
      teacherCount: res.teacherCount,
      minTeacherDaily: res.minTeacherDaily,
      maxTeacherDaily: res.maxTeacherDaily,
      warnings: res.warnings,
    });
    setGenState("added");
    setLevelTab(genLevel);
    router.refresh();
    genTimer.current = setTimeout(() => setGenState("idle"), 2800);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaveState("loading");

    const res = editingId
      ? await updateTimetableEntryAction({
          id: editingId,
          classId: formClassId,
          sectionId: formSectionId,
          subjectId: formSubjectId,
          staffId: formStaffId || undefined,
          dayOfWeek: formDay,
          startTime: formStart,
          endTime: formEnd,
          room: formRoom || undefined,
        })
      : await createTimetableEntryAction({
          classId: formClassId,
          sectionId: formSectionId,
          subjectId: formSubjectId,
          staffId: formStaffId || undefined,
          dayOfWeek: formDay,
          startTime: formStart,
          endTime: formEnd,
          room: formRoom || undefined,
        });

    if (!res.ok) {
      setFormError(res.error ?? "Failed to save slot");
      setSaveState("error");
      setTimeout(() => setSaveState("idle"), 2200);
      return;
    }

    setSaveState("added");
    router.refresh();
    setTimeout(() => {
      setEditorOpen(false);
      setSaveState("idle");
    }, 950);
  };

  const handleDeleteSlot = async () => {
    if (!editingId) return;
    setDelState("loading");
    const res = await deleteTimetableEntryAction(editingId);
    if (!res.ok) {
      setFormError(res.error ?? "Failed to delete");
      setDelState("error");
      setTimeout(() => setDelState("idle"), 1800);
      return;
    }
    setDelState("added");
    router.refresh();
    setTimeout(() => {
      setEditorOpen(false);
      setDelState("idle");
    }, 650);
  };

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[12.5px] text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  const viewTabs: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
    { id: "grid", label: "Weekly Grid", icon: LayoutGrid },
    { id: "teacher", label: "By Teacher", icon: Users },
    { id: "table", label: "List View", icon: List },
  ];

  const levelTabs: { id: LevelTab; label: string; count: number }[] = [
    { id: "ALL", label: "All Levels", count: schedules.length },
    {
      id: "PRIMARY",
      label: "Primary (1–5)",
      count: schedules.filter((s) => s.classLevel === "PRIMARY").length,
    },
    {
      id: "SECONDARY",
      label: "Secondary (6–10)",
      count: schedules.filter((s) => s.classLevel === "SECONDARY").length,
    },
    {
      id: "HIGHER_SECONDARY",
      label: "College (11–12)",
      count: schedules.filter((s) => s.classLevel === "HIGHER_SECONDARY").length,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4">
        {/* Level Switcher + Primary Actions */}
        <section className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* 3-Level Routine Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {levelTabs.map((tab) => {
                const active = levelTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setLevelTab(tab.id);
                      setSelectedClass("ALL");
                    }}
                    className={cn(
                      "relative inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-[12px] font-medium transition-colors cursor-pointer",
                      active
                        ? "text-primary-foreground"
                        : "bg-background border border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="routine-level-tab"
                        transition={{ type: "spring", stiffness: 460, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-primary shadow-xs"
                      />
                    )}
                    <span className="relative">{tab.label}</span>
                    <span
                      className={cn(
                        "relative rounded-full px-1.5 py-0.2 font-mono text-[10px]",
                        active ? "bg-white/20 text-primary-foreground" : "bg-muted"
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setShowGenerator((v) => !v)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-semibold transition-colors cursor-pointer",
                  showGenerator
                    ? "border-primary bg-brand-soft text-primary"
                    : "border-primary/30 bg-brand-soft/60 text-primary hover:bg-brand-soft"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Auto-Generate
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => openCreateModal()}
                disabled={!classes.length}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Period
              </motion.button>
            </div>
          </div>

          {/* Selected Level Shift Summary */}
          {levelTab !== "ALL" && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-[11.5px] text-muted-foreground">
              <span className="font-semibold text-foreground">
                {LEVEL_INFO[levelTab].label}:
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-primary" />
                {LEVEL_INFO[levelTab].shiftHint}
              </span>
              <span>• {LEVEL_INFO[levelTab].sectionsHint}</span>
              <span>
                • Teacher load: {TEACHER_DAILY_MIN_TARGET}–{TEACHER_DAILY_MAX} classes/day (0 overlap)
              </span>
              <span>• Fri &amp; Sat off</span>
            </div>
          )}

          {/* Collapsible Auto-Generator Panel */}
          <AnimatePresence initial={false}>
            {showGenerator && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-1 space-y-4 rounded-xl border border-primary/25 bg-brand-soft/30 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[14px] font-semibold text-foreground">
                        Smart Conflict-Free Routine Generator
                      </h3>
                      <p className="text-[12px] text-muted-foreground">
                        Generates 6 periods/day (Sun–Thu) with zero teacher time overlap, respecting each level&apos;s shift hours, breaks, sections, and {TEACHER_DAILY_MIN_TARGET}–{TEACHER_DAILY_MAX} classes/day teacher balance.
                      </p>
                    </div>
                  </div>

                  {/* Level Picker Cards */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(["PRIMARY", "SECONDARY", "HIGHER_SECONDARY"] as const).map(
                      (lvl) => {
                        const active = genLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => {
                              setGenLevel(lvl);
                              setGenError(null);
                            }}
                            className={cn(
                              "flex flex-col items-start rounded-xl border p-3 text-left transition-colors cursor-pointer",
                              active
                                ? "border-primary bg-card shadow-sm"
                                : "border-border bg-background/70 hover:bg-card"
                            )}
                          >
                            <div className="flex w-full items-center justify-between">
                              <span className="text-[13px] font-semibold text-foreground">
                                {LEVEL_INFO[lvl].label}
                              </span>
                              <span
                                className={cn(
                                  "h-3.5 w-3.5 rounded-full border-2",
                                  active
                                    ? "border-primary bg-primary"
                                    : "border-muted-foreground/30"
                                )}
                              />
                            </div>
                            <span className="mt-1 text-[11px] text-muted-foreground">
                              {LEVEL_INFO[lvl].shiftHint}
                            </span>
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground">
                              <Coffee className="h-2.5 w-2.5" />
                              {LEVEL_INFO[lvl].sectionsHint}
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-[12.5px] text-foreground cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={replaceExisting}
                        onChange={(e) => setReplaceExisting(e.target.checked)}
                        className="h-4 w-4 rounded border-input accent-primary"
                      />
                      <span>
                        Replace existing <strong>{LEVEL_INFO[genLevel].short}</strong> routine
                      </span>
                    </label>

                    <FeedbackButton
                      size="lg"
                      state={genState}
                      onClick={handleGenerate}
                      idleLabel={`Generate ${LEVEL_INFO[genLevel].short} Routine`}
                      loadingLabel="Generating..."
                      addedLabel="Generated!"
                      errorLabel="Try Again"
                      icon={<Sparkles className="h-4 w-4" />}
                    />
                  </div>

                  {genError && (
                    <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{genError}</span>
                    </div>
                  )}

                  {genSummary && (
                    <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-[12px]">
                      <div className="flex flex-wrap items-center gap-3 text-emerald-800 dark:text-emerald-300 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-4 w-4" />
                          Created {genSummary.createdCount} period slots for{" "}
                          {LEVEL_INFO[genSummary.level].short}
                        </span>
                        <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 font-mono text-[10.5px]">
                          0 teacher overlaps
                        </span>
                        <span className="font-mono text-[11px]">
                          Teacher load: {genSummary.minTeacherDaily}–{genSummary.maxTeacherDaily}/day ({genSummary.teacherCount} teachers)
                        </span>
                      </div>
                      {genSummary.warnings.length > 0 && (
                        <ul className="list-disc pl-5 space-y-0.5 text-amber-800 dark:text-amber-300">
                          {genSummary.warnings.slice(0, 4).map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Controls Toolbar */}
        <section className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-background p-1">
              {viewTabs.map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={cn(
                      "relative inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium transition-colors cursor-pointer",
                      active
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="schedule-view-tab"
                        transition={{ type: "spring", stiffness: 460, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-primary shadow-xs"
                      />
                    )}
                    <Icon className="relative h-3.5 w-3.5" />
                    <span className="relative">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                {filtered.length} slot{filtered.length === 1 ? "" : "s"}
              </span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => window.print()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[12px] font-medium text-foreground hover:bg-muted cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </motion.button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teacher, subject, room..."
                className={`${inputClass} pl-8`}
              />
            </div>

            <select
              value={selectedTeacher}
              onChange={(e) => setSelectedTeacher(e.target.value)}
              className={inputClass}
            >
              <option value="ALL">All teachers ({teachers.length})</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className={inputClass}
            >
              <option value="ALL">All classes ({visibleClasses.length})</option>
              {visibleClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className={`${inputClass} flex-1`}
              >
                <option value="ALL">All days (Sun–Thu · Fri/Sat off)</option>
                {WEEK_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  aria-label="Clear filters"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDay("ALL")}
              className={cn(
                "h-7 rounded-full border px-3 text-[11.5px] font-medium transition-colors cursor-pointer",
                selectedDay === "ALL"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              All Days
            </button>
            {WEEK_DAYS.slice(0, 5).map((day) => {
              const count = schedules.filter((s) => {
                if (levelTab !== "ALL" && s.classLevel !== levelTab) return false;
                return s.dayOfWeek.toLowerCase() === day.toLowerCase();
              }).length;
              const active = selectedDay.toLowerCase() === day.toLowerCase();
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(active ? "ALL" : day)}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition-colors cursor-pointer",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{DAY_SHORT[day]}</span>
                  <span className="font-mono text-[10px] opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active View Content */}
        <AnimatePresence mode="wait">
          {viewMode === "grid" && (
            <motion.section
              key="grid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                  <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground/60" />
                  <p className="mt-3 text-[14px] font-semibold text-foreground">
                    {schedules.length === 0
                      ? "No class routine published yet"
                      : "No timetable slots match your filter"}
                  </p>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    Click <strong>Auto-Generate</strong> to build a conflict-free routine for Primary, Secondary, or College, or click <strong>Add Period</strong> to create manually.
                  </p>
                </div>
              ) : (
                <div
                  className={cn(
                    "grid grid-cols-1 gap-3.5",
                    activeWeekDays.length === 1
                      ? "max-w-xl"
                      : activeWeekDays.length >= 5
                      ? "md:grid-cols-2 xl:grid-cols-5"
                      : "md:grid-cols-2 lg:grid-cols-3"
                  )}
                >
                  {activeWeekDays.map((day) => {
                    const dayItems = byDay.get(day) ?? [];
                    return (
                      <div
                        key={day}
                        className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
                      >
                        <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                          <span className="text-[13.5px] font-semibold text-foreground">
                            {day}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground border border-border">
                              {dayItems.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => openCreateModal(day)}
                              aria-label={`Add period on ${day}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary cursor-pointer print:hidden"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 space-y-2.5 p-3">
                          {dayItems.length === 0 ? (
                            <p className="py-6 text-center text-[12px] text-muted-foreground">
                              No classes scheduled
                            </p>
                          ) : (
                            dayItems.map((slot) => (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => openEditModal(slot)}
                                className="group w-full rounded-xl border border-border bg-background p-3 space-y-1.5 text-left transition-colors hover:border-primary/50 hover:bg-brand-soft/20 cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-primary">
                                    <Clock className="h-3 w-3" />
                                    {slot.timeRange}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {slot.room && (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                        <MapPin className="h-2.5 w-2.5" />
                                        {slot.room}
                                      </span>
                                    )}
                                    <Pencil className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 print:hidden" />
                                  </div>
                                </div>

                                <div className="text-[13px] font-semibold text-foreground leading-snug">
                                  <span className="mr-1.5 font-mono text-[11px] font-bold text-muted-foreground">
                                    {slot.subjectCode}
                                  </span>
                                  {slot.subjectName}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 text-[11.5px] text-muted-foreground">
                                  <span className="truncate font-medium text-foreground/80">
                                    {slot.classLabel}
                                  </span>
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <User className="h-3 w-3" />
                                    {slot.teacherName}
                                  </span>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}

          {viewMode === "teacher" && (
            <motion.section
              key="teacher"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 gap-4 lg:grid-cols-2"
            >
              {teacherCards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center lg:col-span-2">
                  <p className="text-[14px] font-semibold text-foreground">
                    No matching teachers found
                  </p>
                </div>
              ) : (
                teacherCards.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/35 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="truncate text-[14.5px] font-semibold text-foreground">
                          {t.name}
                        </div>
                        <div className="text-[11.5px] text-muted-foreground">
                          {t.designation}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-primary/20 bg-brand-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                        {t.weeklyCount} period{t.weeklyCount === 1 ? "" : "s"}/wk
                      </span>
                    </div>

                    <div className="flex-1 space-y-4 p-4">
                      {t.assignments.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                            Assigned subjects ({t.assignments.length})
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {t.assignments.map((a) => (
                              <span
                                key={a.id}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[11.5px] text-foreground"
                              >
                                {a.isClassTeacher && (
                                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                                )}
                                <span className="font-semibold">
                                  {a.className} {a.sectionName}
                                </span>
                                <span className="text-muted-foreground">·</span>
                                <span className="text-muted-foreground">
                                  {a.subjectCode ? `${a.subjectCode} ` : ""}
                                  {a.subjectName}
                                </span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <div className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                          Routine slots ({t.periods.length})
                        </div>
                        {t.periods.length === 0 ? (
                          <p className="text-[12px] text-muted-foreground">
                            No timetable periods match the current filter.
                          </p>
                        ) : (
                          <ul className="space-y-1.5">
                            {t.periods.map((slot) => (
                              <li key={slot.id}>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(slot)}
                                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-background px-3 py-2 text-[12px] text-left hover:border-primary/40 cursor-pointer"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="w-9 shrink-0 font-mono text-[10.5px] font-bold uppercase text-primary">
                                      {DAY_SHORT[normalizeDay(slot.dayOfWeek)] ??
                                        slot.dayOfWeek.slice(0, 3)}
                                    </span>
                                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                      {slot.timeRange}
                                    </span>
                                    <span className="truncate font-medium text-foreground">
                                      {slot.subjectName}
                                    </span>
                                  </div>
                                  <span className="font-mono text-[11px] text-muted-foreground">
                                    {slot.classLabel}
                                    {slot.room ? ` · ${slot.room}` : ""}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </motion.section>
          )}

          {viewMode === "table" && (
            <motion.section
              key="table"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              {filtered.length === 0 ? (
                <div className="px-5 py-10 text-center text-[13px] text-muted-foreground">
                  No timetable entries found for this filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-[11.5px] uppercase tracking-wider text-muted-foreground">
                        <th className="px-5 py-2.5 font-semibold">Day</th>
                        <th className="px-5 py-2.5 font-semibold">Time</th>
                        <th className="px-5 py-2.5 font-semibold">Subject</th>
                        <th className="px-5 py-2.5 font-semibold">Class &amp; Section</th>
                        <th className="px-5 py-2.5 font-semibold">Teacher</th>
                        <th className="px-5 py-2.5 font-semibold">Room</th>
                        <th className="px-5 py-2.5 text-right font-semibold print:hidden">
                          Edit
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filtered.map((s) => (
                        <tr key={s.id} className="hover:bg-muted/25">
                          <td className="px-5 py-3 font-medium text-foreground">
                            {s.dayOfWeek}
                          </td>
                          <td className="px-5 py-3 font-mono text-[12px] text-primary tabular-nums">
                            {s.timeRange}
                          </td>
                          <td className="px-5 py-3 font-medium text-foreground">
                            <span className="mr-1.5 font-mono text-[11px] font-semibold text-muted-foreground">
                              {s.subjectCode}
                            </span>
                            {s.subjectName}
                          </td>
                          <td className="px-5 py-3 text-muted-foreground">
                            {s.classLabel}
                          </td>
                          <td className="px-5 py-3 text-foreground">{s.teacherName}</td>
                          <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">
                            {s.room ?? "—"}
                          </td>
                          <td className="px-5 py-3 text-right print:hidden">
                            <button
                              type="button"
                              onClick={() => openEditModal(s)}
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] font-medium hover:bg-muted cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {/* Create / Edit Period Modal */}
        <AnimatePresence>
          {editorOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
              onClick={() => setEditorOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[16px] font-semibold text-foreground">
                      {editingId ? "Edit Period" : "Add Period to Routine"}
                    </h2>
                    <p className="text-[12px] text-muted-foreground">
                      Overlap &amp; {TEACHER_DAILY_MAX}/day teacher limit are checked automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    aria-label="Close"
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveSlot} className="space-y-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Class
                      </label>
                      <select
                        required
                        value={formClassId}
                        onChange={(e) => {
                          const next = classes.find((c) => c.id === e.target.value);
                          setFormClassId(e.target.value);
                          setFormSectionId(next?.sections[0]?.id ?? "");
                          setFormSubjectId(next?.subjects[0]?.id ?? "");
                          if (next && !editingId) {
                            const shift = getShiftForClass(next.name, next.level);
                            setFormStart(shift.periods[0].startTime);
                            setFormEnd(shift.periods[0].endTime);
                          }
                        }}
                        className={inputClass}
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Section
                      </label>
                      <select
                        required
                        value={formSectionId}
                        onChange={(e) => setFormSectionId(e.target.value)}
                        className={inputClass}
                      >
                        {(formClassObj?.sections ?? []).map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Section {sec.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Subject
                      </label>
                      <select
                        required
                        value={formSubjectId}
                        onChange={(e) => setFormSubjectId(e.target.value)}
                        className={inputClass}
                      >
                        {(formClassObj?.subjects ?? []).map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.code} · {sub.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Teacher
                      </label>
                      <select
                        value={formStaffId}
                        onChange={(e) => setFormStaffId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Unassigned</option>
                        {teachers.map((t) => {
                          const load = teacherLoadForFormDay.get(t.id) ?? 0;
                          return (
                            <option key={t.id} value={t.id}>
                              {t.name} ({load}/{TEACHER_DAILY_MAX} on {DAY_SHORT[formDay] ?? formDay})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Day
                      </label>
                      <select
                        required
                        value={formDay}
                        onChange={(e) => setFormDay(e.target.value)}
                        className={inputClass}
                      >
                        {WEEK_DAYS.slice(0, 5).map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Preset Period Time Chips */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
                      <span>Quick period preset ({formShift.title})</span>
                      {formShift.breakSlot && (
                        <span className="font-mono text-[10px]">
                          Break {formShift.breakSlot.startTime}–{formShift.breakSlot.endTime}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {formShift.periods.map((p) => {
                        const selected =
                          formStart === p.startTime && formEnd === p.endTime;
                        return (
                          <button
                            key={p.periodNumber}
                            type="button"
                            onClick={() => {
                              setFormStart(p.startTime);
                              setFormEnd(p.endTime);
                            }}
                            className={cn(
                              "rounded-lg border px-2 py-1 font-mono text-[10.5px] font-medium transition-colors cursor-pointer",
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {p.label} {p.startTime}–{p.endTime}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Start
                      </label>
                      <input
                        type="time"
                        required
                        value={formStart}
                        onChange={(e) => setFormStart(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        End
                      </label>
                      <input
                        type="time"
                        required
                        value={formEnd}
                        onChange={(e) => setFormEnd(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
                        Room
                      </label>
                      <input
                        value={formRoom}
                        onChange={(e) => setFormRoom(e.target.value)}
                        placeholder="e.g. 204"
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>

                  {formError && (
                    <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[12px] text-destructive">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                    {editingId ? (
                      <FeedbackButton
                        variant="outline"
                        celebrate={false}
                        className="border-destructive/30 text-destructive hover:bg-destructive/10"
                        state={delState}
                        idleLabel="Delete"
                        loadingLabel="..."
                        addedLabel="Deleted"
                        icon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={handleDeleteSlot}
                      />
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditorOpen(false)}
                        className="h-9 rounded-lg border border-border bg-background px-3.5 text-[12.5px] font-medium text-foreground hover:bg-muted cursor-pointer"
                      >
                        Cancel
                      </button>
                      <FeedbackButton
                        type="submit"
                        state={saveState}
                        idleLabel={editingId ? "Save Changes" : "Add Period"}
                        loadingLabel="Saving..."
                        addedLabel={editingId ? "Saved" : "Added"}
                        errorLabel="Retry"
                      />
                    </div>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
