"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { createNoticeAction } from "@/modules/school/actions";
import { deleteNoticeAction } from "@/modules/school/crud-actions";

interface NoticeRow {
  id: string;
  title: string;
  body: string | null;
  audience: string;
  createdAt: string;
}

export function NoticesManager({ notices }: { notices: NoticeRow[] }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<"ALL" | "TEACHERS" | "STUDENTS" | "GUARDIANS">("ALL");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-[14px] font-medium text-foreground">Publish notice</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const res = await createNoticeAction({ title, body, audience });
            setBusy(false);
            if (res.ok) {
              setTitle("");
              setBody("");
              setMsg("Notice published");
            } else {
              setMsg(res.error ?? "Failed");
            }
          }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" required className={`${inputClass} sm:col-span-2`} />
          <select value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)} className={inputClass}>
            <option value="ALL">All</option>
            <option value="TEACHERS">Teachers</option>
            <option value="STUDENTS">Students</option>
            <option value="GUARDIANS">Guardians</option>
          </select>
          <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Details (optional)" className={`${inputClass} sm:col-span-2`} />
          <Button type="submit" disabled={busy} className="h-9">Publish</Button>
        </form>
        {msg && <div className="text-[13px] text-primary">{msg}</div>}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Published notices</h2>
        </div>
        {notices.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">No notices published yet</div>
        ) : (
          <ul className="divide-y divide-border">
            {notices.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-4 px-5 py-3.5 text-[13px]">
                <div>
                  <div className="font-medium text-foreground">{n.title}</div>
                  {n.body && <div className="mt-0.5 text-[12px] text-muted-foreground">{n.body}</div>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge label={n.audience} />
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{n.createdAt}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      await deleteNoticeAction(n.id);
                      setBusy(false);
                      setMsg("Notice deleted");
                    }}
                    className="ml-1 text-[11px] text-muted-foreground hover:text-destructive"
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
  );
}
