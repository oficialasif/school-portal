"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatBdtFromPaisa } from "@/lib/utils/money";

export interface StudentAccountRow {
  id: string;
  studentCode: string;
  fullName: string;
  classLabel: string;
  totalBilledPaisa: number;
  totalPaidPaisa: number;
  duePaisa: number;
  invoiceCount: number;
  statusLabel: string;
}

function splitClassLabel(label: string): { cls: string; sec: string } {
  const parts = label.split(/\s*[—-]\s*/);
  return {
    cls: (parts[0] ?? label).trim(),
    sec: (parts[1] ?? "").trim(),
  };
}

type StatusFilter = "ALL" | "DUE" | "PARTIAL" | "PAID" | "NONE";
type SortOption = "name" | "due_desc" | "billed_desc" | "paid_desc";

export function StudentAccountsView({ rows }: { rows: StudentAccountRow[] }) {
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [sectionFilter, setSectionFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("due_desc");

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      const { cls } = splitClassLabel(r.classLabel);
      if (cls) set.add(cls);
    }
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [rows]);

  const sectionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      const { cls, sec } = splitClassLabel(r.classLabel);
      if (classFilter !== "ALL" && cls !== classFilter) continue;
      if (sec) set.add(sec);
    }
    return Array.from(set).sort();
  }, [rows, classFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      const { cls, sec } = splitClassLabel(r.classLabel);
      if (classFilter !== "ALL" && cls !== classFilter) return false;
      if (sectionFilter !== "ALL" && sec !== sectionFilter) return false;
      if (statusFilter === "DUE" && r.duePaisa <= 0) return false;
      if (
        statusFilter === "PARTIAL" &&
        !(r.totalPaidPaisa > 0 && r.duePaisa > 0)
      )
        return false;
      if (
        statusFilter === "PAID" &&
        (r.totalBilledPaisa === 0 || r.duePaisa > 0)
      )
        return false;
      if (statusFilter === "NONE" && r.invoiceCount > 0) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        r.classLabel.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "due_desc") return b.duePaisa - a.duePaisa;
      if (sortBy === "billed_desc") return b.totalBilledPaisa - a.totalBilledPaisa;
      if (sortBy === "paid_desc") return b.totalPaidPaisa - a.totalPaidPaisa;
      return a.fullName.localeCompare(b.fullName);
    });
  }, [rows, query, classFilter, sectionFilter, statusFilter, sortBy]);

  const totals = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let due = 0;
    for (const r of filtered) {
      billed += r.totalBilledPaisa;
      paid += r.totalPaidPaisa;
      due += r.duePaisa;
    }
    return { billed, paid, due };
  }, [filtered]);

  const hasFilters =
    query.trim().length > 0 ||
    classFilter !== "ALL" ||
    sectionFilter !== "ALL" ||
    statusFilter !== "ALL";

  const clearFilters = () => {
    setQuery("");
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setStatusFilter("ALL");
  };

  const selectClass =
    "h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="space-y-3 border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[14.5px] font-semibold text-foreground">
              Student accounts (read-only)
            </h2>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {filtered.length} / {rows.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            <span className="text-muted-foreground">
              Billed:{" "}
              <strong className="font-mono text-foreground">
                {formatBdtFromPaisa(totals.billed)}
              </strong>
            </span>
            <span className="text-muted-foreground">
              Paid:{" "}
              <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                {formatBdtFromPaisa(totals.paid)}
              </strong>
            </span>
            <span className="text-muted-foreground">
              Due:{" "}
              <strong className="font-mono text-destructive">
                {formatBdtFromPaisa(totals.due)}
              </strong>
            </span>
          </div>
        </div>

        {/* Full Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 pr-1 text-[12px] font-medium text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </div>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, code, class..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value);
              setSectionFilter("ALL");
            }}
            className={selectClass}
          >
            <option value="ALL">All classes</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className={selectClass}
          >
            <option value="ALL">All sections</option>
            {sectionOptions.map((sec) => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className={selectClass}
          >
            <option value="ALL">All statuses</option>
            <option value="DUE">Has dues</option>
            <option value="PARTIAL">Partial</option>
            <option value="PAID">Fully paid</option>
            <option value="NONE">No invoices</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className={selectClass}
          >
            <option value="due_desc">Sort: Highest due</option>
            <option value="billed_desc">Sort: Highest billed</option>
            <option value="paid_desc">Sort: Highest paid</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              aria-label="Clear filters"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-input bg-background px-2.5 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-10 text-center text-[13px] text-muted-foreground">
          No matching student account records found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                <th className="px-5 py-2.5 font-normal">Student</th>
                <th className="px-5 py-2.5 font-normal">Class</th>
                <th className="px-5 py-2.5 text-right font-normal">Invoices</th>
                <th className="px-5 py-2.5 text-right font-normal">Billed</th>
                <th className="px-5 py-2.5 text-right font-normal">Paid</th>
                <th className="px-5 py-2.5 text-right font-normal">Due</th>
                <th className="px-5 py-2.5 text-right font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-muted/25">
                  <td className="px-5 py-3">
                    <div className="font-medium text-foreground">{r.fullName}</div>
                    <div className="font-mono text-[11px] text-muted-foreground">
                      {r.studentCode}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{r.classLabel}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-muted-foreground">
                    {r.invoiceCount}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-foreground">
                    {formatBdtFromPaisa(r.totalBilledPaisa)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-foreground">
                    {formatBdtFromPaisa(r.totalPaidPaisa)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-medium tabular-nums text-foreground">
                    {formatBdtFromPaisa(r.duePaisa)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <StatusBadge label={r.statusLabel} />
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
