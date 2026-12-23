"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Bell,
  Calendar,
  Megaphone,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { createNoticeAction } from "@/modules/school/actions";
import { deleteNoticeAction } from "@/modules/school/crud-actions";
import { cn } from "@/lib/utils";

type Audience = "ALL" | "TEACHERS" | "STUDENTS" | "GUARDIANS";

interface NoticeRow {
  id: string;
  title: string;
  body: string | null;
  audience: string;
  createdAt: string;
}

const AUDIENCE_OPTIONS: { id: Audience; label: string }[] = [
  { id: "ALL", label: "Everyone" },
  { id: "TEACHERS", label: "Teachers" },
  { id: "STUDENTS", label: "Students" },
  { id: "GUARDIANS", label: "Guardians" },
];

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

export function NoticesManager({ notices }: { notices: NoticeRow[] }) {
  const router = useRouter();
  const feedback = useFeedbackMap();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("ALL");
  const [formError, setFormError] = useState<string | null>(null);

  // Filters
  const [query, setQuery] = useState("");
  const [audienceFilter, setAudienceFilter] = useState<Audience | "ANY">("ANY");

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  const counts = useMemo(() => {
    const map: Record<string, number> = { ANY: notices.length };
    for (const opt of AUDIENCE_OPTIONS) map[opt.id] = 0;
    for (const n of notices) {
      const key = n.audience.toUpperCase();
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [notices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notices.filter((n) => {
      if (audienceFilter !== "ANY" && n.audience.toUpperCase() !== audienceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        (n.body ?? "").toLowerCase().includes(q)
      );
    });
  }, [notices, query, audienceFilter]);

  const hasFilters = query.trim().length > 0 || audienceFilter !== "ANY";

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    feedback.set("publish-notice", "loading");
    const res = await createNoticeAction({ title, body, audience });
    if (!res.ok) {
      setFormError(res.error ?? "Failed to publish notice");
      feedback.set("publish-notice", "error", 2200);
      return;
    }
    feedback.set("publish-notice", "added", 2200);
    setTitle("");
    setBody("");
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    const key = `del-${id}`;
    feedback.set(key, "loading");
    const res = await deleteNoticeAction(id);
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
        {/* Publish Notice Form */}
        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
              <Megaphone className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Publish notice
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Choose who should receive this announcement and publish immediately.
              </p>
            </div>
          </div>

          <form onSubmit={handlePublish} className="space-y-3.5">
            {/* Audience Chips */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-muted-foreground mr-1">
                Audience:
              </span>
              {AUDIENCE_OPTIONS.map((opt) => {
                const active = audience === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setAudience(opt.id)}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full border px-3 text-[12px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </motion.button>
                );
              })}
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notice title (e.g. Half-yearly exam schedule published)"
              required
              className={inputClass}
            />

            <textarea
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Details / instructions (optional)"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-destructive">
                {formError ?? ""}
              </span>
              <FeedbackButton
                type="submit"
                state={feedback.get("publish-notice")}
                idleLabel="Publish notice"
                loadingLabel="Publishing..."
                addedLabel="Published"
                errorLabel="Retry"
                icon={<Send className="h-3.5 w-3.5" />}
              />
            </div>
          </form>
        </section>

        {/* Published Notices with Filter Bar */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="space-y-3 border-b border-border px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <h2 className="text-[15px] font-semibold text-foreground">
                  Published notices ({filtered.length}
                  {hasFilters ? ` of ${notices.length}` : ""})
                </h2>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title or details..."
                  className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
            </div>

            {/* Audience Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAudienceFilter("ANY")}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition-colors cursor-pointer",
                  audienceFilter === "ANY"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                All <span className="font-mono text-[10px] opacity-75">{counts.ANY}</span>
              </button>
              {AUDIENCE_OPTIONS.map((opt) => {
                const active = audienceFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAudienceFilter(active ? "ANY" : opt.id)}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                    <span className="font-mono text-[10px] opacity-75">
                      {counts[opt.id] ?? 0}
                    </span>
                  </button>
                );
              })}

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setAudienceFilter("ANY");
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-background px-2.5 text-[11.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-[13.5px] font-medium text-foreground">
                {notices.length === 0
                  ? "No notices published yet"
                  : "No notices match your filter"}
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {notices.length === 0
                  ? "Use the form above to publish your first announcement."
                  : "Try clearing the search or audience filter."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {filtered.map((n) => (
                  <motion.li
                    key={n.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 text-[13px] hover:bg-muted/25 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-semibold text-foreground">{n.title}</div>
                      {n.body && (
                        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                          {n.body}
                        </p>
                      )}
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {n.createdAt}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <StatusBadge label={n.audience} />
                      <FeedbackButton
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px]"
                        state={feedback.get(`del-${n.id}`)}
                        idleLabel={<Trash2 className="h-3 w-3" />}
                        loadingLabel="..."
                        addedLabel="Done"
                        onClick={() => handleDelete(n.id)}
                      />
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>
      </div>
    </MotionConfig>
  );
}
