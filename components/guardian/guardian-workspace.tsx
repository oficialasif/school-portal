"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatBdtFromPaisa } from "@/lib/utils/money";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

export interface GuardianChildView {
  id: string;
  name: string;
  code: string;
  className: string;
  roll: number;
  attendanceRate: string;
  duePaisa: number;
  latestGpa: string;
  results: { id: string; subject: string; obtained: number; maxMarks: number; grade: string }[];
  invoices: { id: string; no: string; period: string; amountPaisa: number; status: string }[];
}

export function GuardianWorkspace({
  childrenList,
  notices,
}: {
  childrenList: GuardianChildView[];
  notices: { id: string; title: string; date: string }[];
}) {
  const [selectedId, setSelectedId] = useState(childrenList[0]?.id ?? "");
  const child = childrenList.find((c) => c.id === selectedId) ?? childrenList[0];

  if (!child) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-[14px] text-muted-foreground">
        No verified linked students yet. Admit a student from the Principal portal first.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[26px] font-medium tracking-tight text-foreground">
          Children
        </h1>

        <div
          role="tablist"
          aria-label="Linked children"
          className="inline-flex flex-wrap rounded-lg border border-border bg-card p-1"
        >
          {childrenList.map((item) => {
            const active = item.id === child.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "relative rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="guardian-child-pill"
                    transition={{ duration: 0.2, ease: EASE }}
                    className="absolute inset-0 z-0 rounded-md bg-primary"
                  />
                )}
                <span className="relative z-10">{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={child.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="space-y-6"
        >
          <div className="flex flex-wrap items-center gap-3 font-mono text-[12px] text-muted-foreground tabular-nums">
            <span className="text-foreground">{child.className}</span>
            <span>·</span>
            <span>Roll {String(child.roll).padStart(2, "0")}</span>
            <span>·</span>
            <span>{child.code}</span>
          </div>

          <section className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard label="Attendance" value={child.attendanceRate} meta="Recorded days" />
            <StatCard label="Fee due" value={formatBdtFromPaisa(child.duePaisa)} meta="Live balance" />
            <StatCard label="Published GPA" value={child.latestGpa} meta="Approved exams" />
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div id="results" className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border px-5 py-3.5">
                <h2 className="text-[14px] font-medium text-foreground">Published results</h2>
              </div>
              {child.results.length === 0 ? (
                <div className="px-5 py-6 text-[13px] text-muted-foreground">
                  No published results yet
                </div>
              ) : (
                <div className="overflow-x-auto scroll-contain">
                  <table className="w-full text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-border text-[12px] text-muted-foreground">
                        <th className="px-5 py-2.5 font-normal">Subject</th>
                        <th className="px-5 py-2.5 text-right font-normal">Marks</th>
                        <th className="px-5 py-2.5 text-right font-normal">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {child.results.map((r) => (
                        <tr key={r.id}>
                          <td className="px-5 py-3 font-medium text-foreground">{r.subject}</td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums">
                            {r.obtained}/{r.maxMarks}
                          </td>
                          <td className="px-5 py-3 text-right font-mono text-muted-foreground">
                            {r.grade}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div id="fees" className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="border-b border-border px-5 py-3.5">
                  <h2 className="text-[14px] font-medium text-foreground">Fees & receipts</h2>
                </div>
                {child.invoices.length === 0 ? (
                  <div className="px-5 py-6 text-[13px] text-muted-foreground">
                    No invoices issued yet
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {child.invoices.map((inv) => (
                      <li
                        key={inv.id}
                        className="flex items-center justify-between px-5 py-3 text-[13px]"
                      >
                        <div>
                          <div className="font-medium text-foreground">{inv.period}</div>
                          <div className="font-mono text-[11px] text-muted-foreground">{inv.no}</div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono tabular-nums">
                            {formatBdtFromPaisa(inv.amountPaisa)}
                          </span>
                          <StatusBadge
                            label={inv.status.charAt(0) + inv.status.slice(1).toLowerCase()}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="border-b border-border px-5 py-3.5">
                  <h2 className="text-[14px] font-medium text-foreground">Notices</h2>
                </div>
                {notices.length === 0 ? (
                  <div className="px-5 py-6 text-[13px] text-muted-foreground">
                    No notices published yet
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {notices.map((n) => (
                      <li key={n.id} className="flex items-center justify-between gap-4 px-5 py-3 text-[13px]">
                        <span className="text-foreground">{n.title}</span>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                          {n.date}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
