"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  BookOpen,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { createStaffAction } from "@/modules/people/actions";
import { createTeacherAssignmentAction } from "@/modules/school/extended-actions";
import { deleteTeacherAssignmentAction } from "@/modules/people/crud-actions";
import { cn } from "@/lib/utils";

const DESIGNATION_OPTIONS = [
  "Assistant Teacher",
  "Senior Teacher",
  "Head Teacher",
  "Assistant Head Teacher",
  "Lecturer",
  "Assistant Professor",
  "Associate Professor",
  "Lab Assistant",
  "Accountant",
  "Office Assistant",
  "Librarian",
  "Support Staff",
] as const;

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
  subjects: { id: string; code: string; name: string }[];
}

interface AssignmentRow {
  id: string;
  staffId: string;
  staffName: string;
  staffDesignation: string;
  classId: string;
  className: string;
  sectionId: string;
  sectionName: string;
  subjectId: string | null;
  subjectCode: string | null;
  subjectName: string;
  isClassTeacher: boolean;
}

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

export function StaffManager({
  staff,
  classes,
  assignments,
}: {
  staff: StaffRow[];
  classes: ClassOpt[];
  assignments: AssignmentRow[];
}) {
  const router = useRouter();
  const feedback = useFeedbackMap();

  // Add staff form
  const [empCode, setEmpCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [selectedDesignation, setSelectedDesignation] = useState<string>(
    DESIGNATION_OPTIONS[0]
  );
  const [customDesignation, setCustomDesignation] = useState("");
  const [phone, setPhone] = useState("");
  const [addStaffError, setAddStaffError] = useState<string | null>(null);

  // Assign teacher form
  const [staffId, setStaffId] = useState(staff[0]?.id ?? "");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const cls = classes.find((c) => c.id === classId) ?? classes[0];
  const [sectionId, setSectionId] = useState(cls?.sections[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState(cls?.subjects[0]?.id ?? "");
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Assignment organization & filters
  const [viewMode, setViewMode] = useState<"grouped" | "table">("grouped");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterClassId, setFilterClassId] = useState<string>("ALL");
  const [filterSectionId, setFilterSectionId] = useState<string>("ALL");
  const [filterSubjectName, setFilterSubjectName] = useState<string>("ALL");
  const [classTeachersOnly, setClassTeachersOnly] = useState(false);

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  // Available section options based on selected filter class
  const filterSectionOptions = useMemo(() => {
    if (filterClassId === "ALL") {
      const unique = new Map<string, string>();
      for (const a of assignments) {
        unique.set(a.sectionName, a.sectionName);
      }
      return Array.from(unique.values()).sort();
    }
    const targetCls = classes.find((c) => c.id === filterClassId);
    return (targetCls?.sections ?? []).map((s) => s.name);
  }, [filterClassId, classes, assignments]);

  // Unique subject names across assignments
  const filterSubjectOptions = useMemo(() => {
    const relevant =
      filterClassId === "ALL"
        ? assignments
        : assignments.filter((a) => a.classId === filterClassId);
    const set = new Set<string>();
    for (const a of relevant) {
      set.add(a.subjectName);
    }
    return Array.from(set).sort();
  }, [assignments, filterClassId]);

  // Filtered assignments
  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignments.filter((a) => {
      if (filterClassId !== "ALL" && a.classId !== filterClassId) return false;
      if (filterSectionId !== "ALL" && a.sectionName !== filterSectionId) return false;
      if (filterSubjectName !== "ALL" && a.subjectName !== filterSubjectName) return false;
      if (classTeachersOnly && !a.isClassTeacher) return false;
      if (q) {
        const hay = `${a.staffName} ${a.staffDesignation} ${a.className} ${a.sectionName} ${a.subjectName} ${a.subjectCode ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    assignments,
    filterClassId,
    filterSectionId,
    filterSubjectName,
    classTeachersOnly,
    searchQuery,
  ]);

  // Group filtered assignments by Class -> Section
  const groupedByClass = useMemo(() => {
    const classMap = new Map<
      string,
      {
        classId: string;
        className: string;
        sections: Map<string, AssignmentRow[]>;
      }
    >();

    for (const a of filteredAssignments) {
      if (!classMap.has(a.classId)) {
        classMap.set(a.classId, {
          classId: a.classId,
          className: a.className,
          sections: new Map(),
        });
      }
      const group = classMap.get(a.classId)!;
      if (!group.sections.has(a.sectionName)) {
        group.sections.set(a.sectionName, []);
      }
      group.sections.get(a.sectionName)!.push(a);
    }

    return Array.from(classMap.values());
  }, [filteredAssignments]);

  const hasActiveFilters =
    filterClassId !== "ALL" ||
    filterSectionId !== "ALL" ||
    filterSubjectName !== "ALL" ||
    classTeachersOnly ||
    searchQuery.trim().length > 0;

  const clearFilters = () => {
    setFilterClassId("ALL");
    setFilterSectionId("ALL");
    setFilterSubjectName("ALL");
    setClassTeachersOnly(false);
    setSearchQuery("");
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalDesignation =
      selectedDesignation === "__CUSTOM__"
        ? customDesignation.trim()
        : selectedDesignation;
    if (!finalDesignation) {
      setAddStaffError("Enter a designation");
      feedback.set("add-staff", "error", 2000);
      return;
    }

    setAddStaffError(null);
    feedback.set("add-staff", "loading");
    const res = await createStaffAction({
      employeeCode: empCode,
      fullName,
      designation: finalDesignation,
      phone,
    });
    if (!res.ok) {
      setAddStaffError(res.error ?? "Failed");
      feedback.set("add-staff", "error", 2200);
      return;
    }
    feedback.set("add-staff", "added", 2200);
    setEmpCode("");
    setFullName("");
    setPhone("");
    setCustomDesignation("");
    router.refresh();
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveStaffId = staffId || staff[0]?.id || "";
    const effectiveClassId = classId || classes[0]?.id || "";
    const effectiveSectionId = sectionId || cls?.sections[0]?.id || "";
    if (!effectiveStaffId || !effectiveSectionId) {
      setAssignError("Select teacher and section");
      feedback.set("assign-teacher", "error", 2000);
      return;
    }

    setAssignError(null);
    feedback.set("assign-teacher", "loading");
    const res = await createTeacherAssignmentAction({
      staffId: effectiveStaffId,
      classId: effectiveClassId,
      sectionId: effectiveSectionId,
      subjectId: subjectId || undefined,
      isClassTeacher,
    });
    if (!res.ok) {
      setAssignError(res.error ?? "Failed");
      feedback.set("assign-teacher", "error", 2200);
      return;
    }
    feedback.set("assign-teacher", "added", 2200);
    setIsClassTeacher(false);
    router.refresh();
  };

  const handleRemoveAssignment = async (id: string) => {
    const key = `rem-${id}`;
    feedback.set(key, "loading");
    const res = await deleteTeacherAssignmentAction(id);
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      return;
    }
    feedback.set(key, "added", 1200);
    router.refresh();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        {/* Top Two Forms: Add Staff & Assign Teacher */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Add Staff Card */}
          <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                  <UserPlus className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[14.5px] font-semibold text-foreground">
                    Add staff
                  </h2>
                  <p className="text-[11.5px] text-muted-foreground">
                    Pick a designation from the dropdown
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                {staff.length} total
              </span>
            </div>

            <form
              onSubmit={handleAddStaff}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              <input
                value={empCode}
                onChange={(e) => setEmpCode(e.target.value)}
                placeholder="EMP-001"
                required
                className={`${inputClass} font-mono`}
              />
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                required
                className={inputClass}
              />
              <select
                value={selectedDesignation}
                onChange={(e) => setSelectedDesignation(e.target.value)}
                required
                className={inputClass}
              >
                {DESIGNATION_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
                <option value="__CUSTOM__">Other (custom)...</option>
              </select>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (optional)"
                className={inputClass}
              />
              {selectedDesignation === "__CUSTOM__" && (
                <input
                  value={customDesignation}
                  onChange={(e) => setCustomDesignation(e.target.value)}
                  placeholder="Type custom designation"
                  required
                  className={`${inputClass} sm:col-span-2`}
                />
              )}
              <div className="flex items-center justify-between gap-2 sm:col-span-2 pt-0.5">
                <span className="text-[11.5px] text-destructive">
                  {addStaffError ?? ""}
                </span>
                <FeedbackButton
                  type="submit"
                  state={feedback.get("add-staff")}
                  idleLabel="Add staff"
                  loadingLabel="Adding..."
                  addedLabel="Added"
                  errorLabel={addStaffError ? "Retry" : "Error"}
                  icon={<Plus className="h-3.5 w-3.5" />}
                />
              </div>
            </form>

            {staff.length > 0 && (
              <ul className="max-h-56 divide-y divide-border overflow-y-auto border-t border-border pt-1 pr-1">
                {staff.map((st) => (
                  <li
                    key={st.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-foreground">
                        {st.fullName}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {st.designation}
                        {st.phone ? ` · ${st.phone}` : ""}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground">
                      {st.employeeCode}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Assign Teacher Card */}
          <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[14.5px] font-semibold text-foreground">
                  Assign teacher
                </h2>
                <p className="text-[11.5px] text-muted-foreground">
                  Link a teacher to a class, section &amp; subject
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAssignTeacher}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              <select
                value={staffId || staff[0]?.id || ""}
                onChange={(e) => setStaffId(e.target.value)}
                required
                className={`${inputClass} sm:col-span-2`}
              >
                <option value="">Select teacher</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} — {s.designation}
                  </option>
                ))}
              </select>

              <select
                value={classId || classes[0]?.id || ""}
                onChange={(e) => {
                  setClassId(e.target.value);
                  const next = classes.find((c) => c.id === e.target.value);
                  setSectionId(next?.sections[0]?.id ?? "");
                  setSubjectId(next?.subjects[0]?.id ?? "");
                }}
                required
                className={inputClass}
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={sectionId || cls?.sections[0]?.id || ""}
                onChange={(e) => setSectionId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">Select section</option>
                {(cls?.sections ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name}
                  </option>
                ))}
              </select>

              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className={`${inputClass} sm:col-span-2`}
              >
                <option value="">All subjects / Class teacher only</option>
                {(cls?.subjects ?? []).map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} · {sub.name}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 text-[12.5px] font-medium text-foreground sm:col-span-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isClassTeacher}
                  onChange={(e) => setIsClassTeacher(e.target.checked)}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>Mark as Class Teacher for this section</span>
              </label>

              <div className="flex items-center justify-between gap-2 sm:col-span-2 pt-0.5">
                <span className="text-[11.5px] text-destructive">
                  {assignError ?? ""}
                </span>
                <FeedbackButton
                  type="submit"
                  disabled={!staff.length || !cls?.sections.length}
                  state={feedback.get("assign-teacher")}
                  idleLabel="Assign teacher"
                  loadingLabel="Assigning..."
                  addedLabel="Assigned"
                  errorLabel="Retry"
                  icon={<UserPlus className="h-3.5 w-3.5" />}
                />
              </div>
            </form>
          </section>
        </div>

        {/* Organized Teacher Assignments Section */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-foreground">
                  Teacher assignments ({filteredAssignments.length}
                  {hasActiveFilters ? ` of ${assignments.length}` : ""})
                </h2>
                <p className="text-[12px] text-muted-foreground">
                  Grouped by class and section — filter by class, section, subject, or teacher.
                </p>
              </div>
            </div>

            {/* View mode switcher */}
            <div className="inline-flex items-center rounded-lg border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grouped")}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors cursor-pointer",
                  viewMode === "grouped"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grouped
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-background p-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search teacher or subject..."
                className={`${inputClass} pl-8`}
              />
            </div>

            <select
              value={filterClassId}
              onChange={(e) => {
                setFilterClassId(e.target.value);
                setFilterSectionId("ALL");
                setFilterSubjectName("ALL");
              }}
              className={inputClass}
            >
              <option value="ALL">All classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={filterSectionId}
              onChange={(e) => setFilterSectionId(e.target.value)}
              className={inputClass}
            >
              <option value="ALL">All sections</option>
              {filterSectionOptions.map((secName) => (
                <option key={secName} value={secName}>
                  Section {secName}
                </option>
              ))}
            </select>

            <select
              value={filterSubjectName}
              onChange={(e) => setFilterSubjectName(e.target.value)}
              className={inputClass}
            >
              <option value="ALL">All subjects</option>
              {filterSubjectOptions.map((subName) => (
                <option key={subName} value={subName}>
                  {subName}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setClassTeachersOnly((v) => !v)}
                className={cn(
                  "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors cursor-pointer",
                  classTeachersOnly
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300"
                    : "border-input bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                <Star className="h-3.5 w-3.5" />
                Class Teachers
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  aria-label="Clear filters"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-input bg-card text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          {filteredAssignments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background p-8 text-center">
              <p className="text-[13.5px] font-medium text-foreground">
                {assignments.length === 0
                  ? "No teacher assignments yet"
                  : "No assignments match your filters"}
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                {assignments.length === 0
                  ? "Use the Assign teacher form above to link teachers to classes and subjects."
                  : "Try clearing one or more filters to view all assignments."}
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {viewMode === "grouped" ? (
                <motion.div
                  key="grouped"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="grid grid-cols-1 gap-4 lg:grid-cols-2"
                >
                  {groupedByClass.map((group) => (
                    <div
                      key={group.classId}
                      className="rounded-xl border border-border bg-background overflow-hidden"
                    >
                      <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                        <span className="text-[14px] font-semibold text-foreground">
                          {group.className}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {group.sections.size} section
                          {group.sections.size > 1 ? "s" : ""}
                        </span>
                      </div>

                      <div className="divide-y divide-border">
                        {Array.from(group.sections.entries()).map(
                          ([secName, rows]) => (
                            <div key={secName} className="p-3.5 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-bold text-primary">
                                  Section {secName}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  {rows.length} teacher{rows.length > 1 ? "s" : ""}
                                </span>
                              </div>

                              <ul className="space-y-1.5">
                                {rows.map((a) => (
                                  <li
                                    key={a.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3 py-2 text-[12.5px]"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-medium text-foreground truncate">
                                          {a.staffName}
                                        </span>
                                        {a.isClassTeacher && (
                                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                                            <Star className="h-2.5 w-2.5 fill-current" />
                                            Class Teacher
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                                        {a.subjectCode && (
                                          <span className="font-mono font-semibold text-primary">
                                            {a.subjectCode}
                                          </span>
                                        )}
                                        <span className="truncate">{a.subjectName}</span>
                                      </div>
                                    </div>

                                    <FeedbackButton
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2 text-[11px]"
                                      state={feedback.get(`rem-${a.id}`)}
                                      idleLabel={<Trash2 className="h-3 w-3" />}
                                      loadingLabel="..."
                                      addedLabel="Done"
                                      onClick={() => handleRemoveAssignment(a.id)}
                                    />
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="table"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-x-auto"
                >
                  <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                        <th className="py-2 pr-3">Class</th>
                        <th className="py-2 pr-3">Section</th>
                        <th className="py-2 pr-3">Subject</th>
                        <th className="py-2 pr-3">Teacher</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {filteredAssignments.map((a) => (
                        <tr key={a.id} className="hover:bg-muted/30">
                          <td className="py-2.5 pr-3 font-medium text-foreground">
                            {a.className}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[12px]">
                            {a.sectionName}
                          </td>
                          <td className="py-2.5 pr-3">
                            {a.subjectCode && (
                              <span className="mr-1.5 font-mono text-[11px] font-semibold text-primary">
                                {a.subjectCode}
                              </span>
                            )}
                            <span>{a.subjectName}</span>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className="font-medium text-foreground">
                              {a.staffName}
                            </span>
                            {a.isClassTeacher && (
                              <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                                <Star className="h-2.5 w-2.5 fill-current" />
                                Class Teacher
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 text-right">
                            <FeedbackButton
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-[11px]"
                              state={feedback.get(`rem-${a.id}`)}
                              idleLabel="Remove"
                              loadingLabel="..."
                              addedLabel="Removed"
                              onClick={() => handleRemoveAssignment(a.id)}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </section>
      </div>
    </MotionConfig>
  );
}
