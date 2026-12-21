"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import {
  bulkImportStudentsCsvAction,
  createAcademicGroupAction,
  deleteAcademicGroupAction,
  promoteClassStudentsAction,
  updateClassLevelAction,
} from "@/modules/academics/v2-actions";
import type { EducationLevel } from "@/generated/prisma/enums";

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
  const [busyId, setBusyId] = useState<string | null>(null);

  // Group form
  const [gCode, setGCode] = useState("");
  const [gName, setGName] = useState("");
  const [gNameBn, setGNameBn] = useState("");
  const [gBusy, setGBusy] = useState(false);

  // Promotion form
  const [fromSessionId, setFromSessionId] = useState(sessions[0]?.id ?? "");
  const [fromClassId, setFromClassId] = useState(classes[0]?.id ?? "");
  const [toSessionId, setToSessionId] = useState(sessions[0]?.id ?? "");
  const [toClassId, setToClassId] = useState(classes[1]?.id ?? classes[0]?.id ?? "");
  const targetSections = classes.find((c) => c.id === toClassId)?.sections ?? [];
  const [toSectionId, setToSectionId] = useState(targetSections[0]?.id ?? "");
  const [toGroupId, setToGroupId] = useState("");
  const [pBusy, setPBusy] = useState(false);

  // Bulk CSV form
  const [csvSessionId, setCsvSessionId] = useState(
    sessions.find((s) => s.isActive)?.id ?? sessions[0]?.id ?? ""
  );
  const [csvClassId, setCsvClassId] = useState(classes[0]?.id ?? "");
  const csvSections = classes.find((c) => c.id === csvClassId)?.sections ?? [];
  const [csvSectionId, setCsvSectionId] = useState(csvSections[0]?.id ?? "");
  const [csvGroupId, setCsvGroupId] = useState("");
  const [csvText, setCsvText] = useState("");
  const [cBusy, setCBusy] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleLevelChange = async (classId: string, level: EducationLevel) => {
    setBusyId(classId);
    const res = await updateClassLevelAction({ classId, level });
    setBusyId(null);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update class level");
      return;
    }
    toast.success("Class level updated");
    router.refresh();
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setGBusy(true);
    const res = await createAcademicGroupAction({ code: gCode, name: gName, nameBn: gNameBn });
    setGBusy(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to create group");
      return;
    }
    toast.success("Department / group added");
    setGCode("");
    setGName("");
    setGNameBn("");
    router.refresh();
  };

  const handleDeleteGroup = async (id: string) => {
    const res = await deleteAcademicGroupAction(id);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to remove group");
      return;
    }
    toast.success("Group removed");
    router.refresh();
  };

  const handlePromote = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveSection = toSectionId || targetSections[0]?.id || "";
    if (!effectiveSection) {
      toast.error("Target class has no active section.");
      return;
    }
    setPBusy(true);
    const res = await promoteClassStudentsAction({
      fromSessionId,
      fromClassId,
      toSessionId,
      toClassId,
      toSectionId: effectiveSection,
      toGroupId,
    });
    setPBusy(false);
    if (!res.ok) {
      toast.error(res.error ?? "Promotion failed");
      return;
    }
    toast.success(`Promoted ${res.promotedCount} student(s)`);
    router.refresh();
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveSection = csvSectionId || csvSections[0]?.id || "";
    if (!effectiveSection) {
      toast.error("Selected class has no active section.");
      return;
    }
    setCBusy(true);
    setImportErrors([]);
    const res = await bulkImportStudentsCsvAction({
      sessionId: csvSessionId,
      classId: csvClassId,
      sectionId: effectiveSection,
      groupId: csvGroupId,
      csvText,
    });
    setCBusy(false);
    if (!res.ok) {
      toast.error(res.error ?? "Import failed");
      return;
    }
    setImportErrors(res.errors ?? []);
    toast.success(`Imported ${res.importedCount} student(s)`);
    if (!res.errors || res.errors.length === 0) setCsvText("");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* 1. Class Education Levels & Primary Portal Policy */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div>
          <h2 className="text-[16px] font-semibold text-foreground">
            Class Education Levels &amp; Portal Policy
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            Classes marked <strong>Primary</strong> allow Principal, Teacher, and Guardian portals
            only — Student Portal login issuance is automatically blocked.
          </p>
        </div>

        {classes.length === 0 ? (
          <p className="mt-4 text-[13px] text-muted-foreground">
            No classes created yet. Add classes under Academics first.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
              >
                <span className="font-semibold text-foreground">{cls.name}</span>
                <select
                  disabled={busyId === cls.id}
                  value={cls.level}
                  onChange={(e) => handleLevelChange(cls.id, e.target.value as EducationLevel)}
                  className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] font-medium"
                >
                  <option value="PRIMARY">Primary (No Student Login)</option>
                  <option value="SECONDARY">Secondary</option>
                  <option value="HIGHER_SECONDARY">Higher Secondary</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Departments / Academic Groups */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-[16px] font-semibold text-foreground">
          Departments &amp; Academic Groups
        </h2>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          Configure streams such as Science, Humanities, and Business Studies for secondary and
          higher secondary enrollments.
        </p>

        <form onSubmit={handleCreateGroup} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            value={gCode}
            onChange={(e) => setGCode(e.target.value)}
            placeholder="Code (e.g. SCI)"
            className={inputClass}
          />
          <input
            required
            value={gName}
            onChange={(e) => setGName(e.target.value)}
            placeholder="Name (e.g. Science)"
            className={inputClass}
          />
          <input
            value={gNameBn}
            onChange={(e) => setGNameBn(e.target.value)}
            placeholder="Bengali name (বিজ্ঞান)"
            className={inputClass}
          />
          <Button type="submit" disabled={gBusy}>
            {gBusy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Add Group
          </Button>
        </form>

        {groups.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {groups.map((g) => (
              <span
                key={g.id}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1.5 text-[12.5px] font-medium text-foreground"
              >
                <span className="font-mono text-[11px] font-bold text-[#16B88D]">{g.code}</span>
                {g.name}
                {g.nameBn ? ` (${g.nameBn})` : ""}
                <button
                  type="button"
                  onClick={() => handleDeleteGroup(g.id)}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Delete group"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 3. Session Promotion Wizard */}
      <form
        onSubmit={handlePromote}
        className="space-y-4 rounded-2xl border border-border bg-card p-6"
      >
        <div>
          <h2 className="text-[16px] font-semibold text-foreground">
            Session Promotion Wizard
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            Promote all active students from one class/session to the next with automatic roll
            numbering.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select
            value={fromSessionId}
            onChange={(e) => setFromSessionId(e.target.value)}
            className={inputClass}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                From: {s.name}
              </option>
            ))}
          </select>
          <select
            value={fromClassId}
            onChange={(e) => setFromClassId(e.target.value)}
            className={inputClass}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                From: {c.name}
              </option>
            ))}
          </select>
          <select
            value={toSessionId}
            onChange={(e) => setToSessionId(e.target.value)}
            className={inputClass}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                To: {s.name}
              </option>
            ))}
          </select>
          <select
            value={toClassId}
            onChange={(e) => {
              setToClassId(e.target.value);
              const firstSec = classes.find((c) => c.id === e.target.value)?.sections[0]?.id ?? "";
              setToSectionId(firstSec);
            }}
            className={inputClass}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                To: {c.name}
              </option>
            ))}
          </select>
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
          <select
            value={toGroupId}
            onChange={(e) => setToGroupId(e.target.value)}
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

        <Button type="submit" disabled={pBusy}>
          {pBusy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <ArrowRight className="mr-2 h-4 w-4" />
          )}
          Promote Active Students
        </Button>
      </form>

      {/* 4. Bulk CSV Student Import */}
      <form
        onSubmit={handleImportCsv}
        className="space-y-4 rounded-2xl border border-border bg-card p-6"
      >
        <div>
          <h2 className="text-[16px] font-semibold text-foreground">
            Bulk Student CSV Import
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            Format per line:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11.5px]">
              fullName,roll,gender,guardianName,guardianPhone
            </code>
          </p>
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
              const firstSec = classes.find((c) => c.id === e.target.value)?.sections[0]?.id ?? "";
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
          rows={5}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={"Ayesha Rahman,1,FEMALE,Rahman Uddin,01700000001\nTanvir Hasan,2,MALE,Karim Hasan,01800000002"}
          className="w-full rounded-xl border border-input bg-background p-3 font-mono text-[12.5px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />

        {importErrors.length > 0 && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-[12px] text-destructive">
            {importErrors.map((err) => (
              <div key={err}>{err}</div>
            ))}
          </div>
        )}

        <Button type="submit" disabled={cBusy}>
          {cBusy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Upload className="mr-2 h-4 w-4" />
          )}
          Import Students
        </Button>
      </form>
    </div>
  );
}
