"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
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

export function StudentAccountsView({ rows }: { rows: StudentAccountRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | "DUE" | "PAID">("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "DUE" && r.duePaisa <= 0) return false;
      if (filter === "PAID" && (r.totalBilledPaisa === 0 || r.duePaisa > 0)) return false;
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        r.classLabel.toLowerCase().includes(q)
      );
    });
  }, [rows, query, filter]);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-[14px] font-semibold text-foreground">
            Student accounts (read-only)
          </h2>
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {filtered.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="h-9 rounded-lg border border-input bg-background px-2.5 text-[12px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <option value="ALL">All students</option>
            <option value="DUE">Has dues</option>
            <option value="PAID">Fully paid</option>
          </select>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, code, class..."
              className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-8 text-center text-[13px] text-muted-foreground">
          No matching student account records found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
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
                <tr key={r.id}>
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
