"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { toast } from "@/components/shared/toast-provider";
import {
  bulkImportStudentsCsvAction,
  createAcademicGroupAction,
  deleteAcademicGroupAction,
  promoteClassStudentsAction,
  updateClassLevelAction,
} from "@/modules/academics/v2-actions";
import type { EducationLevel } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

interface SessionOpt {
  id: string;
  name: string;
  isActive: boolean;
}

interface ClassOpt {
  id: string;
  name: string;
  level: EducationLevel;
  sections: { id: string; name: string }[];
}

interface GroupRow {
  id: string;
  code: string;
  name: string;
  nameBn: string | null;
}

type ToolTab = "levels" | "groups" | "promote" | "import";

const GROUP_PRESETS = [
  { code: "SCI", name: "Science", nameBn: "বিজ্ঞান" },
  { code: "HUM", name: "Humanities", nameBn: "মানবিক" },
  { code: "BUS", name: "Business Studies", nameBn: "ব্যবসায় শিক্ষা" },
  { code: "VOC", name: "Vocational", nameBn: "ভোকেশনাল" },
];

const SAMPLE_CSV = `fullName,roll,gender,guardianName,guardianPhone
Ayesha Rahman,1,FEMALE,Rahman Uddin,01700000001
Tanvir Hasan,2,MALE,Karim Hasan,01800000002
Nusrat Jahan,3,FEMALE,Mizanur Rahman,01900000003`;

const LEVEL_META: Record<
  EducationLevel,
  { label: string; badge: string; hint: string }
> = {
  PRIMARY: {
    label: "Primary",
    badge: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    hint: "No Student Login",
  },
  SECONDARY: {
    label: "Secondary",
    badge: "bg-sky-500/15 text-sky-800 dark:text-sky-300",
    hint: "All Portals",
  },
  HIGHER_SECONDARY: {
    label: "HSC",
    badge: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
    hint: "All Portals",
  },
};

function useFeedbackMap() {
  const [states, setStates] = useState<Record<string, ButtonFeedbackState>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const set = (key: string, next: ButtonFeedbackState, resetMs?: number) => {
    if (timers.current[key]) {
      clearTimeout(timers.current[key]);
      delete timers.current[key];
    }
    setStates((prev) => ({ ...prev, [key]: next }));
    if (resetMs) {
      timers.current[key] = setTimeout(() => {
        setStates((prev) => ({ ...prev, [key]: "idle" }));
      }, resetMs);
    }
  };

  const get = (key: string): ButtonFeedbackState => states[key] ?? "idle";
  return { get, set };
}

export function AcademicV2Manager({
  sessions,
  classes,
  groups,
}: {
  sessions: SessionOpt[];
  classes: ClassOpt[];
  groups: GroupRow[];
}) {
  const router = useRouter();
  const feedback = useFeedbackMap();
  const [activeTab, setActiveTab] = useState<ToolTab>("levels");

  // Level save state
  const [busyLevelId, setBusyLevelId] = useState<string | null>(null);
  const [savedLevelId, setSavedLevelId] = useState<string | null>(null);

  // Group form
  const [gCode, setGCode] = useState("");
  const [gName, setGName] = useState("");
  const [gNameBn, setGNameBn] = useState("");

  // Promotion form
  const [fromSessionId, setFromSessionId] = useState(sessions[0]?.id ?? "");
  const [fromClassId, setFromClassId] = useState(classes[0]?.id ?? "");
  const [toSessionId, setToSessionId] = useState(
    sessions[1]?.id ?? sessions[0]?.id ?? ""
  );
  const [toClassId, setToClassId] = useState(
    classes[1]?.id ?? classes[0]?.id ?? ""
  );
  const targetSections = classes.find((c) => c.id === toClassId)?.sections ?? [];
  const [toSectionId, setToSectionId] = useState(targetSections[0]?.id ?? "");
  const [toGroupId, setToGroupId] = useState("");

  // Bulk CSV form
  const [csvSessionId, setCsvSessionId] = useState(
    sessions.find((s) => s.isActive)?.id ?? sessions[0]?.id ?? ""
  );
  const [csvClassId, setCsvClassId] = useState(classes[0]?.id ?? "");
  const csvSections = classes.find((c) => c.id === csvClassId)?.sections ?? [];
  const [csvSectionId, setCsvSectionId] = useState(csvSections[0]?.id ?? "");
  const [csvGroupId, setCsvGroupId] = useState("");
  const [csvText, setCsvText] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  const levelCounts = useMemo(() => {
    let primary = 0;
    let secondary = 0;
    let hsc = 0;
    for (const c of classes) {
      if (c.level === "PRIMARY") primary += 1;
      else if (c.level === "SECONDARY") secondary += 1;
      else hsc += 1;
    }
    return { primary, secondary, hsc };
  }, [classes]);

  const parsedCsvRowCount = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return 0;
    const hasHeader =
      lines[0].toLowerCase().includes("fullname") ||
      lines[0].toLowerCase().includes("name,");
    return hasHeader ? Math.max(0, lines.length - 1) : lines.length;
  }, [csvText]);

  const tabs: {
    id: ToolTab;
    label: string;
    desc: string;
    icon: typeof ShieldCheck;
  }[] = [
    {
      id: "levels",
      label: "Class Levels",
      desc: "Login policy",
      icon: ShieldCheck,
    },
    {
      id: "groups",
      label: "Groups",
      desc: `${groups.length} active`,
      icon: Layers,
    },
    {
      id: "promote",
      label: "Promote",
      desc: "Next session",
      icon: GraduationCap,
    },
    {
      id: "import",
      label: "CSV Import",
      desc: "Bulk add",
      icon: FileSpreadsheet,
    },
  ];

  const handleLevelChange = async (classId: string, level: EducationLevel) => {
    setBusyLevelId(classId);
    const res = await updateClassLevelAction({ classId, level });
    setBusyLevelId(null);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update class level");
      return;
    }
    setSavedLevelId(classId);
    toast.success("Class level updated");
    setTimeout(() => {
      setSavedLevelId((curr) => (curr === classId ? null : curr));
    }, 1800);
    router.refresh();
  };

  const handleAddPresetGroup = async (preset: (typeof GROUP_PRESETS)[number]) => {
    const key = `preset-group-${preset.code}`;
    feedback.set(key, "loading");
    const res = await createAcademicGroupAction(preset);
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to add group");
      return;
    }
    feedback.set(key, "added", 2000);
    router.refresh();
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    feedback.set("add-group", "loading");
    const res = await createAcademicGroupAction({
      code: gCode,
      name: gName,
      nameBn: gNameBn,
    });
    if (!res.ok) {
      feedback.set("add-group", "error", 2000);
      toast.error(res.error ?? "Failed to create group");
      return;
    }
    feedback.set("add-group", "added", 2000);
    setGCode("");
    setGName("");
    setGNameBn("");
    router.refresh();
  };

  const handleDeleteGroup = async (id: string, name: string) => {
    const res = await deleteAcademicGroupAction(id);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to remove group");
      return;
    }
    toast.success(`${name} removed`);
    router.refresh();
  };

  const handlePromote = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveSection = toSectionId || targetSections[0]?.id || "";
    if (!effectiveSection) {
      toast.error("Target class has no active section.");
      return;
    }
    feedback.set("promote-students", "loading");
    const res = await promoteClassStudentsAction({
      fromSessionId,
      fromClassId,
      toSessionId,
      toClassId,
      toSectionId: effectiveSection,
      toGroupId,
    });
    if (!res.ok) {
      feedback.set("promote-students", "error", 2200);
      toast.error(res.error ?? "Promotion failed");
      return;
    }
    feedback.set("promote-students", "added", 2500);
    router.refresh();
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveSection = csvSectionId || csvSections[0]?.id || "";
    if (!effectiveSection) {
      toast.error("Selected class has no active section.");
      return;
    }
    feedback.set("import-csv", "loading");
    setImportErrors([]);
    const res = await bulkImportStudentsCsvAction({
      sessionId: csvSessionId,
      classId: csvClassId,
      sectionId: effectiveSection,
      groupId: csvGroupId,
      csvText,
    });
    if (!res.ok) {
      feedback.set("import-csv", "error", 2200);
      toast.error(res.error ?? "Import failed");
      return;
    }
    setImportErrors(res.errors ?? []);
    feedback.set("import-csv", "added", 2500);
    if (!res.errors || res.errors.length === 0) setCsvText("");
    router.refresh();
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "students-import-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        {/* Clean 4-Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-1.5 sm:grid-cols-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="groups-tools-active-tab"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-brand-soft/80 border border-primary/20 shadow-xs"
                  />
                )}
                <span
                  className={cn(
                    "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="relative min-w-0">
                  <span className="block truncate text-[13px] font-semibold">
                    {tab.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {tab.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {/* 1. Class Education Levels */}
          {activeTab === "levels" && (
            <motion.section
              key="levels"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-semibold text-foreground">
                    Class Levels &amp; Student Login Policy
                  </h2>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    Choose whether each class is <strong>Primary</strong>,{" "}
                    <strong>Secondary</strong>, or <strong>Higher Secondary</strong>.
                    Primary classes automatically block Student Portal login (only Principal,
                    Teacher &amp; Guardian can log in).
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-800 dark:text-amber-300">
                    Primary: {levelCounts.primary}
                  </span>
                  <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-sky-800 dark:text-sky-300">
                    Secondary: {levelCounts.secondary}
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-800 dark:text-emerald-300">
                    HSC: {levelCounts.hsc}
                  </span>
                </div>
              </div>

              {classes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
                  <p className="text-[13.5px] font-medium text-foreground">
                    No classes created yet
                  </p>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    Go to <strong>Academics</strong> first to publish Class 1–12 in one click.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {classes.map((cls) => {
                    const meta = LEVEL_META[cls.level];
                    const isSaved = savedLevelId === cls.id;
                    return (
                      <div
                        key={cls.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-semibold text-foreground">
                              {cls.name}
                            </span>
                            {isSaved && (
                              <motion.span
                                initial={{ scale: 0.7, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400"
                              >
                                <Check className="h-3 w-3" /> Saved
                              </motion.span>
                            )}
                          </div>
                          <span
                            className={cn(
                              "mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                              meta.badge
                            )}
                          >
                            {meta.hint}
                          </span>
                        </div>
                        <select
                          disabled={busyLevelId === cls.id}
                          value={cls.level}
                          onChange={(e) =>
                            handleLevelChange(cls.id, e.target.value as EducationLevel)
                          }
                          className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] font-medium"
                        >
                          <option value="PRIMARY">Primary</option>
                          <option value="SECONDARY">Secondary</option>
                          <option value="HIGHER_SECONDARY">Higher Secondary</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}

          {/* 2. Departments / Academic Groups */}
          {activeTab === "groups" && (
            <motion.section
              key="groups"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5"
            >
              <div>
                <h2 className="text-[16px] font-semibold text-foreground">
                  Departments &amp; Academic Groups
                </h2>
                <p className="mt-1 text-[12.5px] text-muted-foreground">
                  Streams like <strong>Science</strong>, <strong>Humanities</strong>, and{" "}
                  <strong>Business Studies</strong> are used when promoting or importing
                  Class 9–12 students.
                </p>
              </div>

              {/* One-click Presets */}
              <div className="space-y-2 rounded-xl border border-border bg-background p-4">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Quick-add common groups
                </div>
                <div className="flex flex-wrap gap-2">
                  {GROUP_PRESETS.map((preset) => {
                    const exists = groups.some(
                      (g) => g.code.toUpperCase() === preset.code
                    );
                    if (exists) {
                      return (
                        <span
                          key={preset.code}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-[12px] font-medium text-emerald-700 dark:text-emerald-300"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {preset.name} ({preset.nameBn})
                        </span>
                      );
                    }
                    return (
                      <FeedbackButton
                        key={preset.code}
                        size="sm"
                        variant="outline"
                        state={feedback.get(`preset-group-${preset.code}`)}
                        idleLabel={`${preset.name} (${preset.code})`}
                        addedLabel="Added"
                        icon={<Plus className="h-3 w-3" />}
                        onClick={() => handleAddPresetGroup(preset)}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Custom Group Form */}
              <form
                onSubmit={handleCreateGroup}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-4"
              >
                <input
                  required
                  value={gCode}
                  onChange={(e) => setGCode(e.target.value)}
                  placeholder="Code (e.g. ART)"
                  className={inputClass}
                />
                <input
                  required
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="English name"
                  className={inputClass}
                />
                <input
                  value={gNameBn}
                  onChange={(e) => setGNameBn(e.target.value)}
                  placeholder="Bengali name (optional)"
                  className={inputClass}
                />
                <FeedbackButton
                  type="submit"
                  state={feedback.get("add-group")}
                  idleLabel="Add custom group"
                  addedLabel="Added"
                  icon={<Plus className="h-3.5 w-3.5" />}
                />
              </form>

              {/* Active Groups */}
              <div className="border-t border-border pt-4">
                <div className="mb-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Active groups ({groups.length})
                </div>
                {groups.length === 0 ? (
                  <p className="text-[12.5px] text-muted-foreground">
                    No groups added yet. Click any preset above to add in one click.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {groups.map((g) => (
                      <span
                        key={g.id}
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1.5 text-[12.5px] font-medium text-foreground"
                      >
                        <span className="font-mono text-[11px] font-bold text-primary">
                          {g.code}
                        </span>
                        {g.name}
                        {g.nameBn ? (
                          <span className="text-muted-foreground">({g.nameBn})</span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(g.id, g.name)}
                          className="text-muted-foreground transition-colors hover:text-destructive cursor-pointer"
                          aria-label={`Delete ${g.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {/* 3. Session Promotion Wizard */}
          {activeTab === "promote" && (
            <motion.form
              key="promote"
              onSubmit={handlePromote}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6"
            >
              <div>
                <h2 className="text-[16px] font-semibold text-foreground">
                  Promote Students to Next Class / Session
                </h2>
                <p className="mt-1 text-[12.5px] text-muted-foreground">
                  Use this at the end of a session to move all active students forward with
                  automatic roll numbers. Already-promoted students are safely skipped.
                </p>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
                {/* FROM Card */}
                <div className="space-y-3 rounded-xl border border-border bg-background p-4">
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-muted-foreground">
                    Move From (Current)
                  </div>
                  <div className="space-y-2.5">
                    <div>
                      <label className="mb-1 block text-[11.5px] text-muted-foreground">
                        Source Session
                      </label>
                      <select
                        value={fromSessionId}
                        onChange={(e) => setFromSessionId(e.target.value)}
                        className={inputClass}
                      >
                        {sessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                            {s.isActive ? " (Active)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-muted-foreground">
                        Source Class
                      </label>
                      <select
                        value={fromClassId}
                        onChange={(e) => setFromClassId(e.target.value)}
                        className={inputClass}
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-primary">
                    <ArrowRight className="h-4 w-4 rotate-90 lg:rotate-0" />
                  </span>
                </div>

                {/* TO Card */}
                <div className="space-y-3 rounded-xl border border-primary/25 bg-brand-soft/30 p-4">
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-primary">
                    Move To (Destination)
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11.5px] text-muted-foreground">
                        Target Session
                      </label>
                      <select
                        value={toSessionId}
                        onChange={(e) => setToSessionId(e.target.value)}
                        className={inputClass}
                      >
                        {sessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                            {s.isActive ? " (Active)" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-muted-foreground">
                        Target Class
                      </label>
                      <select
                        value={toClassId}
                        onChange={(e) => {
                          setToClassId(e.target.value);
                          const firstSec =
                            classes.find((c) => c.id === e.target.value)?.sections[0]?.id ??
                            "";
                          setToSectionId(firstSec);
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
                      <label className="mb-1 block text-[11.5px] text-muted-foreground">
                        Target Section
                      </label>
                      <select
                        value={toSectionId || targetSections[0]?.id || ""}
                        onChange={(e) => setToSectionId(e.target.value)}
                        className={inputClass}
                      >
                        {targetSections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Section {sec.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-muted-foreground">
                        Group (Optional)
                      </label>
                      <select
                        value={toGroupId}
                        onChange={(e) => setToGroupId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">No group</option>
                        {groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  Roll numbers continue automatically inside the target section.
                </span>
                <FeedbackButton
                  type="submit"
                  size="lg"
                  state={feedback.get("promote-students")}
                  idleLabel="Promote Active Students"
                  loadingLabel="Promoting..."
                  addedLabel="Promoted"
                  icon={<ArrowRight className="h-4 w-4" />}
                />
              </div>
            </motion.form>
          )}

          {/* 4. Bulk CSV Student Import */}
          {activeTab === "import" && (
            <motion.form
              key="import"
              onSubmit={handleImportCsv}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-semibold text-foreground">
                    Bulk Student CSV Import
                  </h2>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    Add up to 300 students at once by pasting comma-separated rows.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCsvText(SAMPLE_CSV)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[12px] font-medium text-foreground hover:bg-muted cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    Load sample
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[12px] font-medium text-foreground hover:bg-muted cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Template CSV
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-[11.5px] text-muted-foreground">
                <span className="font-semibold text-foreground">Column order:</span>
                {["fullName", "roll", "gender", "guardianName", "guardianPhone"].map(
                  (col) => (
                    <code
                      key={col}
                      className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {col}
                    </code>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <select
                  value={csvSessionId}
                  onChange={(e) => setCsvSessionId(e.target.value)}
                  className={inputClass}
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={csvClassId}
                  onChange={(e) => {
                    setCsvClassId(e.target.value);
                    const firstSec =
                      classes.find((c) => c.id === e.target.value)?.sections[0]?.id ?? "";
                    setCsvSectionId(firstSec);
                  }}
                  className={inputClass}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={csvSectionId || csvSections[0]?.id || ""}
                  onChange={(e) => setCsvSectionId(e.target.value)}
                  className={inputClass}
                >
                  {csvSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      Section {sec.name}
                    </option>
                  ))}
                </select>
                <select
                  value={csvGroupId}
                  onChange={(e) => setCsvGroupId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">No group (optional)</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                required
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={SAMPLE_CSV}
                className="w-full rounded-xl border border-input bg-background p-3 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-ring"
              />

              {importErrors.length > 0 && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-[12px] text-destructive space-y-1">
                  {importErrors.map((err) => (
                    <div key={err}>{err}</div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="text-[12px] text-muted-foreground">
                  {parsedCsvRowCount > 0 ? (
                    <>
                      Detected{" "}
                      <strong className="text-foreground">
                        {parsedCsvRowCount} student row
                        {parsedCsvRowCount > 1 ? "s" : ""}
                      </strong>{" "}
                      ready to import.
                    </>
                  ) : (
                    "Paste student rows or click Load sample to try."
                  )}
                </span>
                <FeedbackButton
                  type="submit"
                  size="lg"
                  state={feedback.get("import-csv")}
                  idleLabel="Import Students"
                  loadingLabel="Importing..."
                  addedLabel="Imported"
                  icon={<Upload className="h-4 w-4" />}
                />
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
