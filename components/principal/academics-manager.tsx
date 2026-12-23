"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { toast } from "@/components/shared/toast-provider";
import {
  BANGLADESH_CURRICULUM,
  DEFAULT_SECTION_OPTIONS,
  STREAM_LABELS,
  getClassPresetByName,
  type CurriculumStream,
} from "@/lib/curriculum/bangladesh";
import {
  createClassAction,
  createSectionAction,
  createSubjectAction,
} from "@/modules/school/actions";
import { createAcademicSessionAction } from "@/modules/school/extended-actions";
import {
  activateSessionAction,
  deleteClassAction,
} from "@/modules/school/crud-actions";
import {
  deleteSectionAction,
  deleteSubjectAction,
  publishCurriculumPresetAction,
} from "@/modules/academics/preset-actions";
import type { EducationLevel } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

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
  nameBn: string | null;
  level: EducationLevel;
  sortOrder: number;
  sections: { id: string; name: string }[];
  subjects: {
    id: string;
    code: string;
    name: string;
    nameBn: string | null;
    maxMarks: number;
    isOptional: boolean;
  }[];
}

const SESSION_YEAR_PRESETS = ["2025", "2026", "2027", "2028"];

const LEVEL_BADGE_MAP: Record<EducationLevel, string> = {
  PRIMARY: "Primary",
  SECONDARY: "Secondary",
  HIGHER_SECONDARY: "HSC",
};

const QUICK_GROUPS: { label: string; range: [number, number] }[] = [
  { label: "All (1–12)", range: [1, 12] },
  { label: "Primary (1–5)", range: [1, 5] },
  { label: "Junior (6–8)", range: [6, 8] },
  { label: "SSC (9–10)", range: [9, 10] },
  { label: "HSC (11–12)", range: [11, 12] },
];

function useFeedbackStates() {
  const [states, setStates] = useState<Record<string, ButtonFeedbackState>>({});
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const set = (key: string, next: ButtonFeedbackState, autoResetMs?: number) => {
    if (timersRef.current[key]) {
      clearTimeout(timersRef.current[key]);
      delete timersRef.current[key];
    }
    setStates((prev) => ({ ...prev, [key]: next }));
    if (autoResetMs && autoResetMs > 0) {
      timersRef.current[key] = setTimeout(() => {
        setStates((prev) => ({ ...prev, [key]: "idle" }));
      }, autoResetMs);
    }
  };

  const get = (key: string): ButtonFeedbackState => states[key] ?? "idle";

  return { get, set };
}

export function AcademicsManager({
  sessions,
  classes,
}: {
  sessions: SessionRow[];
  classes: ClassRow[];
}) {
  const router = useRouter();
  const feedback = useFeedbackStates();

  // Session form state
  const currentYear = String(new Date().getFullYear());
  const defaultYear =
    SESSION_YEAR_PRESETS.find((y) => !sessions.some((s) => s.name === y)) ??
    String(Number(currentYear) + 1);
  const [sessName, setSessName] = useState(defaultYear);
  const [sessStart, setSessStart] = useState(`${defaultYear}-01-01`);
  const [sessEnd, setSessEnd] = useState(`${defaultYear}-12-31`);

  // Curriculum selector state (no typing required)
  const [selectedClassNums, setSelectedClassNums] = useState<number[]>(() => {
    const missing = BANGLADESH_CURRICULUM.filter(
      (preset) => !classes.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())
    ).map((p) => p.number);
    return missing.length > 0 ? missing : [];
  });
  const [selectedSections, setSelectedSections] = useState<string[]>(["A", "B"]);
  const [selectedSubjectCodes, setSelectedSubjectCodes] = useState<
    Record<number, string[]>
  >(() => {
    const initial: Record<number, string[]> = {};
    for (const preset of BANGLADESH_CURRICULUM) {
      initial[preset.number] = preset.subjects.map((s) => s.code);
    }
    return initial;
  });
  const [activePreviewClass, setActivePreviewClass] = useState<number>(
    () =>
      BANGLADESH_CURRICULUM.find(
        (p) => !classes.some((c) => c.name.toLowerCase() === p.name.toLowerCase())
      )?.number ?? 1
  );
  const [streamFilter, setStreamFilter] = useState<CurriculumStream | "ALL">("ALL");

  // Overview card expand state
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});

  // Optional custom entry fallback (collapsed by default)
  const [showCustom, setShowCustom] = useState(false);
  const [customClassName, setCustomClassName] = useState("");
  const [customSectionClassId, setCustomSectionClassId] = useState(classes[0]?.id ?? "");
  const [customSectionName, setCustomSectionName] = useState("");
  const [customSubjectClassId, setCustomSubjectClassId] = useState(classes[0]?.id ?? "");
  const [customSubjectCode, setCustomSubjectCode] = useState("");
  const [customSubjectName, setCustomSubjectName] = useState("");

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  // Lookup existing DB classes by normalized name
  const existingClassByName = useMemo(() => {
    const map = new Map<string, ClassRow>();
    for (const c of classes) {
      map.set(c.name.toLowerCase(), c);
    }
    return map;
  }, [classes]);

  const activePreset = useMemo(
    () =>
      BANGLADESH_CURRICULUM.find((p) => p.number === activePreviewClass) ??
      BANGLADESH_CURRICULUM[0],
    [activePreviewClass]
  );

  const availableStreams = useMemo(() => {
    const set = new Set<CurriculumStream>();
    for (const s of activePreset.subjects) {
      set.add(s.stream);
    }
    return Array.from(set);
  }, [activePreset]);

  const visibleSubjects = useMemo(() => {
    if (streamFilter === "ALL" || !availableStreams.includes(streamFilter)) {
      return activePreset.subjects;
    }
    return activePreset.subjects.filter((s) => s.stream === streamFilter);
  }, [activePreset, streamFilter, availableStreams]);

  const totalSelectedSubjects = useMemo(
    () =>
      selectedClassNums.reduce(
        (sum, num) => sum + (selectedSubjectCodes[num]?.length ?? 0),
        0
      ),
    [selectedClassNums, selectedSubjectCodes]
  );

  const handleSelectYearPreset = (year: string) => {
    setSessName(year);
    setSessStart(`${year}-01-01`);
    setSessEnd(`${year}-12-31`);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    feedback.set("add-session", "loading");
    const res = await createAcademicSessionAction({
      name: sessName,
      startDate: sessStart,
      endDate: sessEnd,
      isActive: sessions.length === 0,
    });
    if (!res.ok) {
      feedback.set("add-session", "error", 2000);
      toast.error(res.error ?? "Failed to add session");
      return;
    }
    feedback.set("add-session", "added", 2200);
    const nextYear = String(Number(sessName) + 1);
    if (!Number.isNaN(Number(sessName))) {
      setSessName(nextYear);
      setSessStart(`${nextYear}-01-01`);
      setSessEnd(`${nextYear}-12-31`);
    }
    router.refresh();
  };

  const handleActivateSession = async (sessionId: string) => {
    const key = `activate-${sessionId}`;
    feedback.set(key, "loading");
    const res = await activateSessionAction(sessionId);
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to activate session");
      return;
    }
    feedback.set(key, "added", 1800);
    router.refresh();
  };

  const toggleClassNum = (num: number) => {
    setSelectedClassNums((prev) => {
      if (prev.includes(num)) {
        const next = prev.filter((n) => n !== num);
        if (activePreviewClass === num && next.length > 0) {
          setActivePreviewClass(next[0]);
        }
        return next;
      }
      setActivePreviewClass(num);
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const selectRange = (start: number, end: number) => {
    const nums = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    setSelectedClassNums(nums);
    setActivePreviewClass(nums[0]);
    setStreamFilter("ALL");
  };

  const toggleSection = (sec: string) => {
    setSelectedSections((prev) =>
      prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec].sort()
    );
  };

  const toggleSubjectCode = (classNum: number, code: string) => {
    setSelectedSubjectCodes((prev) => {
      const current = prev[classNum] ?? [];
      const next = current.includes(code)
        ? current.filter((c) => c !== code)
        : [...current, code];
      return { ...prev, [classNum]: next };
    });
  };

  const setAllSubjectsForClass = (classNum: number, selectAll: boolean) => {
    const preset = BANGLADESH_CURRICULUM.find((p) => p.number === classNum);
    if (!preset) return;
    setSelectedSubjectCodes((prev) => ({
      ...prev,
      [classNum]: selectAll ? preset.subjects.map((s) => s.code) : [],
    }));
  };

  const handlePublishSelected = async () => {
    if (selectedClassNums.length === 0) {
      toast.error("Select at least one class to publish.");
      return;
    }

    feedback.set("publish-curriculum", "loading");
    const payload = selectedClassNums
      .map((num) => BANGLADESH_CURRICULUM.find((p) => p.number === num))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((preset) => {
        const chosenCodes = new Set(selectedSubjectCodes[preset.number] ?? []);
        return {
          name: preset.name,
          nameBn: preset.nameBn,
          level: preset.level,
          sortOrder: preset.sortOrder,
          sections: selectedSections,
          subjects: preset.subjects
            .filter((s) => chosenCodes.has(s.code))
            .map((s) => ({
              code: s.code,
              name: s.name,
              nameBn: s.nameBn,
              maxMarks: s.maxMarks,
              isOptional: s.isOptional,
            })),
        };
      });

    const res = await publishCurriculumPresetAction({ classes: payload });
    if (!res.ok) {
      feedback.set("publish-curriculum", "error", 2200);
      toast.error(res.error ?? "Failed to publish curriculum");
      return;
    }

    feedback.set("publish-curriculum", "added", 2600);
    const totalNew = res.createdClasses + res.createdSections + res.createdSubjects;
    if (totalNew === 0) {
      toast.info("All selected classes, sections & subjects are already added.");
    }
    router.refresh();
  };

  const handleQuickAddSection = async (classId: string, sectionName: string) => {
    const key = `quick-sec-${classId}-${sectionName}`;
    feedback.set(key, "loading");
    const res = await createSectionAction({ classId, name: sectionName });
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to add section");
      return;
    }
    feedback.set(key, "added", 2000);
    router.refresh();
  };

  const handleSyncMissingSubjects = async (cls: ClassRow) => {
    const preset = getClassPresetByName(cls.name);
    if (!preset) return;
    const key = `sync-sub-${cls.id}`;
    feedback.set(key, "loading");

    const res = await publishCurriculumPresetAction({
      classes: [
        {
          name: cls.name,
          nameBn: preset.nameBn,
          level: preset.level,
          sortOrder: preset.sortOrder,
          sections: ["A", "B"],
          subjects: preset.subjects.map((s) => ({
            code: s.code,
            name: s.name,
            nameBn: s.nameBn,
            maxMarks: s.maxMarks,
            isOptional: s.isOptional,
          })),
        },
      ],
    });
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to sync subjects");
      return;
    }
    feedback.set(key, "added", 2200);
    router.refresh();
  };

  const handleDeleteClass = async (id: string, name: string) => {
    const key = `del-cls-${id}`;
    feedback.set(key, "loading");
    const res = await deleteClassAction(id);
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to delete class");
      return;
    }
    toast.success(`${name} deleted`);
    router.refresh();
  };

  const handleDeleteSection = async (id: string) => {
    const res = await deleteSectionAction(id);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete section");
      return;
    }
    router.refresh();
  };

  const handleDeleteSubject = async (id: string) => {
    const res = await deleteSubjectAction(id);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete subject");
      return;
    }
    router.refresh();
  };

  const handleCustomClass = async (e: React.FormEvent) => {
    e.preventDefault();
    feedback.set("custom-class", "loading");
    const res = await createClassAction({
      name: customClassName,
      sortOrder: classes.length + 1,
    });
    if (!res.ok) {
      feedback.set("custom-class", "error", 2000);
      toast.error(res.error ?? "Failed to add class");
      return;
    }
    feedback.set("custom-class", "added", 2000);
    setCustomClassName("");
    router.refresh();
  };

  const handleCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClassId = customSectionClassId || classes[0]?.id || "";
    if (!targetClassId) return;
    feedback.set("custom-section", "loading");
    const res = await createSectionAction({
      classId: targetClassId,
      name: customSectionName,
    });
    if (!res.ok) {
      feedback.set("custom-section", "error", 2000);
      toast.error(res.error ?? "Failed to add section");
      return;
    }
    feedback.set("custom-section", "added", 2000);
    setCustomSectionName("");
    router.refresh();
  };

  const handleCustomSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClassId = customSubjectClassId || classes[0]?.id || "";
    if (!targetClassId) return;
    feedback.set("custom-subject", "loading");
    const res = await createSubjectAction({
      classId: targetClassId,
      code: customSubjectCode,
      name: customSubjectName,
    });
    if (!res.ok) {
      feedback.set("custom-subject", "error", 2000);
      toast.error(res.error ?? "Failed to add subject");
      return;
    }
    feedback.set("custom-subject", "added", 2000);
    setCustomSubjectCode("");
    setCustomSubjectName("");
    router.refresh();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        {/* 1. Academic Sessions */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Academic sessions
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Pick a year preset or adjust dates, then add.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {SESSION_YEAR_PRESETS.map((year) => {
                const exists = sessions.some((s) => s.name === year);
                const selected = sessName === year;
                return (
                  <motion.button
                    key={year}
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => handleSelectYearPreset(year)}
                    className={cn(
                      "inline-flex h-7 items-center gap-1 rounded-full border px-3 font-mono text-[11.5px] font-medium transition-colors cursor-pointer",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : exists
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {exists && <Check className="h-3 w-3" />}
                    {year}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleCreateSession}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-4"
          >
            <input
              value={sessName}
              onChange={(e) => setSessName(e.target.value)}
              placeholder="2027"
              required
              className={inputClass}
            />
            <input
              type="date"
              value={sessStart}
              onChange={(e) => setSessStart(e.target.value)}
              required
              className={`${inputClass} font-mono`}
            />
            <input
              type="date"
              value={sessEnd}
              onChange={(e) => setSessEnd(e.target.value)}
              required
              className={`${inputClass} font-mono`}
            />
            <FeedbackButton
              type="submit"
              state={feedback.get("add-session")}
              idleLabel="Add session"
              addedLabel="Added"
              icon={<Plus className="h-3.5 w-3.5" />}
            />
          </form>

          {sessions.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-1">
              {sessions.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
                >
                  <div>
                    <span className="font-medium text-foreground">{s.name}</span>
                    <span className="ml-3 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {s.startDate} → {s.endDate}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={s.isActive ? "Active" : "Draft"} />
                    {!s.isActive && (
                      <FeedbackButton
                        size="sm"
                        variant="outline"
                        state={feedback.get(`activate-${s.id}`)}
                        idleLabel="Activate"
                        loadingLabel="Activating..."
                        addedLabel="Activated"
                        onClick={() => handleActivateSession(s.id)}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 2. Quick Select & Publish Curriculum Builder (Bangladesh Class 1–12) */}
        <section className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="p-5 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-foreground">
                    Quick select &amp; publish curriculum
                  </h2>
                  <p className="text-[12px] text-muted-foreground">
                    Bangladesh NCTB presets for Class 1–12 with Section A &amp; B and auto class-based subject codes (e.g.{" "}
                    <span className="font-mono text-foreground">101</span> for Class 1,{" "}
                    <span className="font-mono text-foreground">701</span> for Class 7).
                  </p>
                </div>
              </div>
            </div>

            {/* Step 1: Select Classes */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-foreground">
                  1. Select classes ({selectedClassNums.length}/12)
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_GROUPS.map((grp) => {
                    const count = grp.range[1] - grp.range[0] + 1;
                    const isExact =
                      selectedClassNums.length === count &&
                      selectedClassNums.every(
                        (n) => n >= grp.range[0] && n <= grp.range[1]
                      );
                    return (
                      <motion.button
                        key={grp.label}
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => selectRange(grp.range[0], grp.range[1])}
                        className={cn(
                          "h-7 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer",
                          isExact
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        {grp.label}
                      </motion.button>
                    );
                  })}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedClassNums([])}
                    className="h-7 rounded-full border border-border bg-background px-2.5 text-[11.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  >
                    Clear
                  </motion.button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {BANGLADESH_CURRICULUM.map((preset) => {
                  const isSelected = selectedClassNums.includes(preset.number);
                  const existing = existingClassByName.get(preset.name.toLowerCase());
                  const hasAllSubjects =
                    existing &&
                    preset.subjects.every((sub) =>
                      existing.subjects.some((e) => e.code === sub.code)
                    );

                  return (
                    <motion.button
                      key={preset.number}
                      type="button"
                      whileHover={{ y: -1.5 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 500, damping: 28 }}
                      onClick={() => toggleClassNum(preset.number)}
                      className={cn(
                        "relative flex flex-col items-start rounded-xl border p-3 text-left transition-colors cursor-pointer",
                        isSelected
                          ? "border-primary bg-brand-soft/60 shadow-sm shadow-primary/10"
                          : "border-border bg-background hover:border-primary/40 hover:bg-muted/40"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="text-[13px] font-semibold text-foreground">
                          {preset.name}
                        </span>
                        <span
                          className={cn(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/30 bg-transparent"
                          )}
                        >
                          {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                      </div>
                      <span className="mt-0.5 text-[11px] text-muted-foreground">
                        {preset.nameBn}
                      </span>
                      <div className="mt-2 flex w-full items-center justify-between gap-1">
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                          {preset.number}01+
                        </span>
                        {hasAllSubjects ? (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <Check className="h-2.5 w-2.5" />
                            Added
                          </span>
                        ) : existing ? (
                          <span className="font-mono text-[10px] font-medium text-amber-600 dark:text-amber-400">
                            {existing.subjects.length}/{preset.subjects.length}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {preset.subjects.length} subj
                          </span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select Sections */}
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-foreground">
                <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                <span>2. Sections per class:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {DEFAULT_SECTION_OPTIONS.map((sec) => {
                  const active = selectedSections.includes(sec);
                  return (
                    <motion.button
                      key={sec}
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => toggleSection(sec)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-medium transition-colors cursor-pointer",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/15"
                          : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      {active && <Check className="h-3 w-3 stroke-[2.75]" />}
                      Section {sec}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Review & Select Subjects */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-foreground">
                  <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>3. Subjects &amp; codes preview</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllSubjectsForClass(activePreset.number, true)}
                    className="rounded-md px-2 py-1 text-[11.5px] font-medium text-primary hover:bg-brand-soft cursor-pointer"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllSubjectsForClass(activePreset.number, false)}
                    className="rounded-md px-2 py-1 text-[11.5px] font-medium text-muted-foreground hover:bg-muted cursor-pointer"
                  >
                    Deselect all
                  </button>
                </div>
              </div>

              {/* Class Tabs */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {BANGLADESH_CURRICULUM.map((preset) => {
                  const isActiveTab = preset.number === activePreviewClass;
                  const isChosenClass = selectedClassNums.includes(preset.number);
                  const chosenCount = selectedSubjectCodes[preset.number]?.length ?? 0;
                  return (
                    <motion.button
                      key={preset.number}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setActivePreviewClass(preset.number);
                        setStreamFilter("ALL");
                      }}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
                        isActiveTab
                          ? "border-primary bg-background text-foreground shadow-sm"
                          : isChosenClass
                          ? "border-border bg-brand-soft/40 text-foreground hover:bg-brand-soft/70"
                          : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <span>{preset.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {chosenCount}/{preset.subjects.length}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Stream Filter (shown when a class has multiple streams like SSC/HSC) */}
              {availableStreams.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStreamFilter("ALL")}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                      streamFilter === "ALL"
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    All ({activePreset.subjects.length})
                  </button>
                  {availableStreams.map((stream) => (
                    <button
                      key={stream}
                      type="button"
                      onClick={() => setStreamFilter(stream)}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                        streamFilter === stream
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {STREAM_LABELS[stream].en}
                    </button>
                  ))}
                </div>
              )}

              {/* Subject Grid */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activePreset.number}-${streamFilter}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {visibleSubjects.map((sub) => {
                    const checked = (
                      selectedSubjectCodes[activePreset.number] ?? []
                    ).includes(sub.code);
                    const existingCls = existingClassByName.get(
                      activePreset.name.toLowerCase()
                    );
                    const alreadyInDb = existingCls?.subjects.some(
                      (e) => e.code === sub.code
                    );

                    return (
                      <motion.button
                        key={sub.code}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toggleSubjectCode(activePreset.number, sub.code)}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer",
                          checked
                            ? "border-primary/40 bg-brand-soft/40 text-foreground"
                            : "border-border bg-background text-muted-foreground hover:bg-muted/40"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold",
                              checked
                                ? "border-primary/30 bg-background text-primary"
                                : "border-border bg-muted text-muted-foreground"
                            )}
                          >
                            {sub.code}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-medium text-foreground">
                              {sub.name}
                            </div>
                            <div className="truncate text-[11px] text-muted-foreground">
                              {sub.nameBn}
                              {sub.stream !== "COMMON" && (
                                <span className="ml-1.5 opacity-75">
                                  · {STREAM_LABELS[sub.stream].en}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {alreadyInDb && (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                              Added
                            </span>
                          )}
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded border transition-colors",
                              checked
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-muted-foreground/30"
                            )}
                          >
                            {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-3.5 sm:px-6">
            <div className="text-[12.5px] text-muted-foreground">
              {selectedClassNums.length > 0 ? (
                <>
                  Ready to publish{" "}
                  <strong className="text-foreground">
                    {selectedClassNums.length} class
                    {selectedClassNums.length > 1 ? "es" : ""}
                  </strong>
                  ,{" "}
                  <strong className="text-foreground">
                    {selectedSections.length
                      ? `Section ${selectedSections.join(", ")}`
                      : "no sections"}
                  </strong>
                  , and{" "}
                  <strong className="text-foreground">
                    {totalSelectedSubjects} subjects
                  </strong>
                  . Existing entries are skipped safely.
                </>
              ) : (
                "Select one or more classes above to publish."
              )}
            </div>

            <FeedbackButton
              size="lg"
              state={feedback.get("publish-curriculum")}
              disabled={selectedClassNums.length === 0}
              onClick={handlePublishSelected}
              idleLabel="Publish selected"
              loadingLabel="Publishing..."
              addedLabel="Added"
              icon={<Plus className="h-4 w-4" />}
            />
          </div>
        </section>

        {/* 3. Published Classes Overview */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Published classes ({classes.length})
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Review sections and subject codes per class. Use quick buttons to fill missing sections or subjects.
              </p>
            </div>
          </div>

          {classes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
              <p className="text-[13.5px] font-medium text-foreground">
                No classes published yet
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Select classes above and click <strong>Publish selected</strong> to set up Class 1–12 in one click.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {classes.map((c) => {
                const preset = getClassPresetByName(c.name);
                const missingSections = ["A", "B"].filter(
                  (sec) => !c.sections.some((s) => s.name.toUpperCase() === sec)
                );
                const missingSubjectCount = preset
                  ? preset.subjects.filter(
                      (ps) => !c.subjects.some((s) => s.code === ps.code)
                    ).length
                  : 0;
                const isExpanded = Boolean(expandedClasses[c.id]);
                const visibleClassSubjects = isExpanded
                  ? c.subjects
                  : c.subjects.slice(0, 6);

                return (
                  <motion.div
                    key={c.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col rounded-xl border border-border bg-background p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[14.5px] font-semibold text-foreground">
                            {c.name}
                          </span>
                          <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                            {LEVEL_BADGE_MAP[c.level]}
                          </span>
                        </div>
                        {c.nameBn && (
                          <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                            {c.nameBn}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteClass(c.id, c.name)}
                        aria-label={`Delete ${c.name}`}
                        className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Sections */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                        Sections:
                      </span>
                      {c.sections.map((s) => (
                        <span
                          key={s.id}
                          className="group inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground"
                        >
                          {s.name}
                          <button
                            type="button"
                            onClick={() => handleDeleteSection(s.id)}
                            aria-label={`Remove section ${s.name}`}
                            className="text-muted-foreground opacity-60 transition-opacity hover:text-destructive group-hover:opacity-100 cursor-pointer"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))}
                      {missingSections.map((sec) => (
                        <FeedbackButton
                          key={sec}
                          size="sm"
                          variant="subtle"
                          className="h-6 px-2 text-[10.5px]"
                          state={feedback.get(`quick-sec-${c.id}-${sec}`)}
                          idleLabel={`+ ${sec}`}
                          addedLabel={`${sec} Added`}
                          loadingLabel="..."
                          onClick={() => handleQuickAddSection(c.id, sec)}
                        />
                      ))}
                    </div>

                    {/* Subjects */}
                    <div className="space-y-1.5 border-t border-border pt-2.5 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground">
                          Subjects ({c.subjects.length})
                        </span>
                        {missingSubjectCount > 0 && (
                          <FeedbackButton
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[10.5px]"
                            state={feedback.get(`sync-sub-${c.id}`)}
                            idleLabel={`+ ${missingSubjectCount} preset`}
                            addedLabel="Added"
                            loadingLabel="Adding..."
                            onClick={() => handleSyncMissingSubjects(c)}
                          />
                        )}
                      </div>

                      {c.subjects.length === 0 ? (
                        <p className="text-[11.5px] text-muted-foreground">
                          No subjects added yet.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {visibleClassSubjects.map((sub) => (
                            <span
                              key={sub.id}
                              className="group inline-flex max-w-full items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] text-foreground"
                            >
                              <span className="font-mono text-[10.5px] font-semibold text-primary">
                                {sub.code}
                              </span>
                              <span className="truncate max-w-[140px]" title={sub.name}>
                                {sub.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubject(sub.id)}
                                aria-label={`Remove ${sub.name}`}
                                className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 cursor-pointer"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      {c.subjects.length > 6 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedClasses((prev) => ({
                              ...prev,
                              [c.id]: !prev[c.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              Show less <ChevronUp className="h-3 w-3" />
                            </>
                          ) : (
                            <>
                              Show all {c.subjects.length} subjects{" "}
                              <ChevronDown className="h-3 w-3" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Optional Custom Entry Fallback (collapsed by default) */}
        <section className="rounded-2xl border border-border bg-card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowCustom((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-muted/40 cursor-pointer"
          >
            <span className="text-[13px] font-medium text-muted-foreground">
              Need a custom class, section, or subject?
            </span>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-foreground">
              {showCustom ? "Hide" : "Open custom form"}
              {showCustom ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {showCustom && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden border-t border-border"
              >
                <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-3">
                  <form onSubmit={handleCustomClass} className="flex gap-2">
                    <input
                      value={customClassName}
                      onChange={(e) => setCustomClassName(e.target.value)}
                      placeholder="Custom class (e.g. Play)"
                      required
                      className={`${inputClass} flex-1 min-w-0`}
                    />
                    <FeedbackButton
                      type="submit"
                      size="md"
                      state={feedback.get("custom-class")}
                      idleLabel="Add"
                      addedLabel="Added"
                    />
                  </form>

                  <form onSubmit={handleCustomSection} className="flex gap-2">
                    <select
                      value={customSectionClassId || classes[0]?.id || ""}
                      onChange={(e) => setCustomSectionClassId(e.target.value)}
                      required
                      className={`${inputClass} w-28`}
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      value={customSectionName}
                      onChange={(e) => setCustomSectionName(e.target.value)}
                      placeholder="Section (e.g. E)"
                      required
                      className={`${inputClass} flex-1 min-w-0`}
                    />
                    <FeedbackButton
                      type="submit"
                      size="md"
                      disabled={!classes.length}
                      state={feedback.get("custom-section")}
                      idleLabel="Add"
                      addedLabel="Added"
                    />
                  </form>

                  <form onSubmit={handleCustomSubject} className="flex gap-2">
                    <select
                      value={customSubjectClassId || classes[0]?.id || ""}
                      onChange={(e) => setCustomSubjectClassId(e.target.value)}
                      required
                      className={`${inputClass} w-24`}
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      value={customSubjectCode}
                      onChange={(e) => setCustomSubjectCode(e.target.value)}
                      placeholder="Code"
                      required
                      className={`${inputClass} w-20`}
                    />
                    <input
                      value={customSubjectName}
                      onChange={(e) => setCustomSubjectName(e.target.value)}
                      placeholder="Subject"
                      required
                      className={`${inputClass} flex-1 min-w-0`}
                    />
                    <FeedbackButton
                      type="submit"
                      size="md"
                      disabled={!classes.length}
                      state={feedback.get("custom-subject")}
                      idleLabel="Add"
                      addedLabel="Added"
                    />
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </MotionConfig>
  );
}
