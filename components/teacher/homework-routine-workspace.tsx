"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, FileUp, Link2, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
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

interface SubmissionRow {
  id: string;
  studentName: string;
  studentCode: string;
  answerText: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  submittedAt: string;
}

interface HomeworkRow {
  id: string;
  title: string;
  instructions: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  subject: string;
  section: string;
  dueDate: string;
  submissions: SubmissionRow[];
}

interface TimetableRow {
  id: string;
  dayOfWeek: string;
  timeRange: string;
  subject: string;
  section: string;
  room: string | null;
  attachmentUrl: string | null;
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
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<"hw" | "tt" | null>(null);
  const hwFileRef = useRef<HTMLInputElement>(null);
  const ttFileRef = useRef<HTMLInputElement>(null);

  const [hwSectionId, setHwSectionId] = useState(sections[0]?.id ?? "");
  const hwSection = sections.find((s) => s.id === hwSectionId) ?? sections[0];
  const [hwSubjectId, setHwSubjectId] = useState(hwSection?.subjects[0]?.id ?? "");
  const [hwTitle, setHwTitle] = useState("");
  const [hwInstructions, setHwInstructions] = useState("");
  const [hwLink, setHwLink] = useState("");
  const [hwLinkName, setHwLinkName] = useState("");
  const [hwDue, setHwDue] = useState(defaultDate);

  const [ttSectionId, setTtSectionId] = useState(sections[0]?.id ?? "");
  const ttSection = sections.find((s) => s.id === ttSectionId) ?? sections[0];
  const [ttSubjectId, setTtSubjectId] = useState(ttSection?.subjects[0]?.id ?? "");
  const [day, setDay] = useState("Sunday");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:45");
  const [room, setRoom] = useState("");
  const [ttLink, setTtLink] = useState("");

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleFileUpload = async (file: File, target: "hw" | "tt") => {
    setUploading(target);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body }).catch(() => null);
    setUploading(null);

    if (!res) {
      toast.error("Upload failed. Please paste a Google Drive link instead.");
      return;
    }
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      url?: string;
      name?: string;
      error?: string;
    };
    if (!res.ok || !data.url) {
      toast.info(
        data.error ?? "Paste a Google Drive share link instead (0 MB database cost)."
      );
      return;
    }
    if (target === "hw") {
      setHwLink(data.url);
      setHwLinkName(data.name ?? file.name);
    } else {
      setTtLink(data.url);
    }
    toast.success(`Uploaded: ${data.name ?? file.name}`);
  };

  if (!sections.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-[13px] text-muted-foreground">
        Add classes, sections, and subjects from the Principal portal first.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Publish Homework */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">
              Publish homework / assignment
            </h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Use plain text, paste a Google Drive link (recommended — 0 MB DB space), or upload a file.
            </p>
          </div>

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
                instructions: hwInstructions,
                attachmentUrl: hwLink,
                attachmentName: hwLinkName || (hwLink ? "Attachment link" : undefined),
                dueDate: hwDue,
              });
              setBusy(false);
              if (res.ok) {
                setHwTitle("");
                setHwInstructions("");
                setHwLink("");
                setHwLinkName("");
                toast.success("Homework published & students notified");
                router.refresh();
              } else {
                toast.error(res.error ?? "Failed to publish homework");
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
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <select
              value={hwSubjectId}
              onChange={(e) => setHwSubjectId(e.target.value)}
              className={inputClass}
            >
              <option value="">Subject</option>
              {(hwSection?.subjects ?? []).map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>

            <input
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder="Assignment title"
              required
              className={`${inputClass} sm:col-span-2`}
            />

            <textarea
              value={hwInstructions}
              onChange={(e) => setHwInstructions(e.target.value)}
              placeholder="Plain text instructions (optional)..."
              rows={3}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring sm:col-span-2"
            />

            <div className="flex gap-2 sm:col-span-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={hwLink}
                  onChange={(e) => setHwLink(e.target.value)}
                  placeholder="https://drive.google.com/... (optional link)"
                  className={`${inputClass} pl-8`}
                />
              </div>
              <input
                ref={hwFileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file, "hw");
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading === "hw"}
                onClick={() => hwFileRef.current?.click()}
                className="h-9 shrink-0"
              >
                {uploading === "hw" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <FileUp className="mr-1.5 h-3.5 w-3.5" />
                    Upload
                  </>
                )}
              </Button>
            </div>

            <input
              type="date"
              value={hwDue}
              onChange={(e) => setHwDue(e.target.value)}
              required
              className={`${inputClass} font-mono`}
            />
            <Button type="submit" disabled={busy || !hwSubjectId} className="h-9">
              Publish &amp; Notify
            </Button>
          </form>

          {homeworks.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              <AnimatePresence initial={false}>
                {homeworks.map((h) => (
                  <motion.li
                    key={h.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2 py-3 text-[13px]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-foreground">{h.title}</div>
                        <div className="text-[12px] text-muted-foreground">
                          {h.section} · {h.subject} · Due {h.dueDate}
                        </div>
                        {h.instructions && (
                          <p className="mt-1 whitespace-pre-wrap text-[12px] text-muted-foreground">
                            {h.instructions}
                          </p>
                        )}
                        {h.attachmentUrl && (
                          <a
                            href={h.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            {h.attachmentName || "Open attachment"}
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await deleteHomeworkAction(h.id);
                          setBusy(false);
                          toast.success("Homework deleted");
                          router.refresh();
                        }}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                        aria-label="Delete homework"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {h.submissions.length > 0 && (
                      <div className="rounded-lg border border-border bg-muted/40 p-2.5 space-y-1.5">
                        <div className="font-mono text-[11px] font-medium text-muted-foreground">
                          Submissions ({h.submissions.length})
                        </div>
                        {h.submissions.map((sub) => (
                          <div key={sub.id} className="text-[12px] border-t border-border/60 pt-1.5 first:border-0 first:pt-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-foreground">
                                {sub.studentName} ({sub.studentCode})
                              </span>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {sub.submittedAt}
                              </span>
                            </div>
                            {sub.answerText && (
                              <p className="mt-0.5 text-muted-foreground">{sub.answerText}</p>
                            )}
                            {sub.attachmentUrl && (
                              <a
                                href={sub.attachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" />
                                {sub.attachmentName || "View submitted link"}
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        {/* Class Routine */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-[14px] font-semibold text-foreground">Class routine</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Add weekly slots and optional syllabus or Google Drive routine link.
            </p>
          </div>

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
                attachmentUrl: ttLink,
              });
              setBusy(false);
              if (res.ok) {
                setRoom("");
                setTtLink("");
                toast.success("Routine entry added");
                router.refresh();
              } else {
                toast.error(res.error ?? "Failed to add slot");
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
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <select
              value={ttSubjectId}
              onChange={(e) => setTtSubjectId(e.target.value)}
              className={inputClass}
            >
              <option value="">Subject</option>
              {(ttSection?.subjects ?? []).map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
            <select value={day} onChange={(e) => setDay(e.target.value)} className={inputClass}>
              {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Room (204)"
              className={inputClass}
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
              className={`${inputClass} font-mono`}
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
              className={`${inputClass} font-mono`}
            />

            <div className="flex gap-2 sm:col-span-2">
              <input
                value={ttLink}
                onChange={(e) => setTtLink(e.target.value)}
                placeholder="Optional Drive / routine file link"
                className={inputClass}
              />
              <input
                ref={ttFileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file, "tt");
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading === "tt"}
                onClick={() => ttFileRef.current?.click()}
                className="h-9 shrink-0"
              >
                {uploading === "tt" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <FileUp className="mr-1.5 h-3.5 w-3.5" />
                    Upload
                  </>
                )}
              </Button>
            </div>

            <Button type="submit" disabled={busy || !ttSubjectId} className="sm:col-span-2 h-9">
              Add slot
            </Button>
          </form>

          {timetables.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              <AnimatePresence initial={false}>
                {timetables.map((t) => (
                  <motion.li
                    key={t.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0, overflow: "hidden" }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center justify-between py-2.5 text-[13px]"
                  >
                    <div>
                      <div className="font-medium text-foreground">{t.subject}</div>
                      <div className="text-[12px] text-muted-foreground">
                        {t.section} · {t.dayOfWeek}
                      </div>
                      {t.attachmentUrl && (
                        <a
                          href={t.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View file / link
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {t.timeRange}
                        {t.room ? ` · ${t.room}` : ""}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await deleteTimetableEntryAction(t.id);
                          setBusy(false);
                          toast.success("Slot deleted");
                          router.refresh();
                        }}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Delete slot"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
