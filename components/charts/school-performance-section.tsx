"use client";

import { useMemo, useState } from "react";
import { SchoolPerformanceChart } from "@/components/charts/school-performance-chart";
import { cn } from "@/lib/utils";

interface HistoricalRow {
  id: string;
  year: number;
  examLabel: string;
  className: string | null;
  appearedCount: number;
  passedCount: number;
  passRate: number;
  averageGpa: number | null;
}

function getCategory(passRate: number | null): {
  grade: "A" | "B" | "C" | "D" | null;
  label: string;
  bgClass: string;
} {
  if (passRate === null) {
    return { grade: null, label: "Pending Data", bgClass: "bg-muted" };
  }
  if (passRate >= 90) {
    return { grade: "A", label: "Excellent", bgClass: "bg-[#214A1E]" };
  }
  if (passRate >= 75) {
    return { grade: "B", label: "Very Good", bgClass: "bg-[#335C30]" };
  }
  if (passRate >= 55) {
    return { grade: "C", label: "Satisfactory", bgClass: "bg-amber-600" };
  }
  return { grade: "D", label: "Needs Focus", bgClass: "bg-destructive" };
}

export function SchoolPerformanceSection({
  historicalResults,
  fallbackSummary,
}: {
  historicalResults: HistoricalRow[];
  fallbackSummary: {
    totalAppeared: number;
    totalPassed: number;
    totalFailed: number;
    overallPassRate: number | null;
    category: "A" | "B" | "C" | "D" | null;
    categoryLabel: string;
    chartData: { label: string; passed: number; failed: number; passRate: number }[];
  };
}) {
  const years = useMemo(() => {
    const set = new Set<number>();
    for (const r of historicalResults) set.add(r.year);
    return Array.from(set).sort((a, b) => b - a);
  }, [historicalResults]);

  const [selectedYear, setSelectedYear] = useState<string>("ALL");

  const view = useMemo(() => {
    if (selectedYear === "ALL" || historicalResults.length === 0) {
      return {
        totalAppeared: fallbackSummary.totalAppeared,
        totalPassed: fallbackSummary.totalPassed,
        totalFailed: fallbackSummary.totalFailed,
        overallPassRate: fallbackSummary.overallPassRate,
        category: getCategory(fallbackSummary.overallPassRate),
        chartData: fallbackSummary.chartData,
      };
    }

    const yr = Number(selectedYear);
    const filtered = historicalResults.filter((r) => r.year === yr);
    const totalAppeared = filtered.reduce((sum, r) => sum + r.appearedCount, 0);
    const totalPassed = filtered.reduce((sum, r) => sum + r.passedCount, 0);
    const totalFailed = Math.max(0, totalAppeared - totalPassed);
    const overallPassRate =
      totalAppeared > 0
        ? Math.round((totalPassed / totalAppeared) * 1000) / 10
        : null;

    const chartData = filtered.map((r) => ({
      label: r.className ? `${r.examLabel} (${r.className})` : r.examLabel,
      passed: r.passedCount,
      failed: Math.max(0, r.appearedCount - r.passedCount),
      passRate: r.passRate,
    }));

    return {
      totalAppeared,
      totalPassed,
      totalFailed,
      overallPassRate,
      category: getCategory(overallPassRate),
      chartData,
    };
  }, [selectedYear, historicalResults, fallbackSummary]);

  return (
    <div className="rounded-3xl border border-border bg-card p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h2 className="text-[19px] font-bold text-foreground">
            Performance Overview &amp; Category
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Overall aggregate statistics only — individual student results are kept
            private.
          </p>
        </div>

        {view.category.grade ? (
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-2.5">
            <span
              className={cn(
                "inline-flex h-11 w-11 items-center justify-center rounded-xl font-sans text-[22px] font-black text-white",
                view.category.bgClass
              )}
            >
              {view.category.grade}
            </span>
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Category
              </div>
              <div className="text-[14px] font-bold text-foreground">
                {view.category.label}
              </div>
            </div>
          </div>
        ) : (
          <span className="rounded-full bg-muted px-3.5 py-1.5 text-[12px] font-semibold text-muted-foreground">
            Category: Pending Data
          </span>
        )}
      </div>

      {/* Year Filter Pills */}
      {years.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Year:
          </span>
          <button
            type="button"
            onClick={() => setSelectedYear("ALL")}
            className={cn(
              "rounded-full px-3.5 py-1 text-[12px] font-semibold transition-colors",
              selectedYear === "ALL"
                ? "bg-[#214A1E] text-[#E8EFE4]"
                : "border border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            All Years
          </button>
          {years.map((yr) => {
            const active = selectedYear === String(yr);
            return (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(String(yr))}
                className={cn(
                  "rounded-full px-3.5 py-1 font-mono text-[12px] font-semibold transition-colors",
                  active
                    ? "bg-[#214A1E] text-[#E8EFE4]"
                    : "border border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {yr}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl bg-background p-4">
          <div className="text-[11.5px] text-muted-foreground">Evaluated</div>
          <div className="mt-1 text-[22px] font-extrabold text-foreground tabular-nums">
            {view.totalAppeared}
          </div>
        </div>
        <div className="rounded-2xl bg-[#E8EFE4] p-4 dark:bg-[#90B96D]/15">
          <div className="text-[11.5px] text-[#214A1E] dark:text-[#90B96D]">
            Total Passed
          </div>
          <div className="mt-1 text-[22px] font-extrabold text-[#214A1E] tabular-nums dark:text-[#90B96D]">
            {view.totalPassed}
          </div>
        </div>
        <div className="rounded-2xl bg-muted/70 p-4">
          <div className="text-[11.5px] text-muted-foreground">Total Failed</div>
          <div className="mt-1 text-[22px] font-extrabold text-foreground tabular-nums">
            {view.totalFailed}
          </div>
        </div>
        <div className="rounded-2xl bg-background p-4">
          <div className="text-[11.5px] text-muted-foreground">Overall Rate</div>
          <div className="mt-1 text-[22px] font-extrabold text-foreground tabular-nums">
            {view.overallPassRate !== null ? `${view.overallPassRate}%` : "—"}
          </div>
        </div>
      </div>

      {view.chartData.length > 0 ? (
        <div className="mt-6 border-t border-border pt-5">
          <SchoolPerformanceChart data={view.chartData} />
        </div>
      ) : (
        <p className="mt-5 rounded-2xl border border-dashed border-border p-5 text-center text-[13px] text-muted-foreground">
          No chart records available for the selected year.
        </p>
      )}

      <p className="mt-4 text-[11.5px] text-muted-foreground">
        Category scale: <strong>A</strong> ≥ 90% · <strong>B</strong> 75–89% ·{" "}
        <strong>C</strong> 55–74% · <strong>D</strong> &lt; 55% overall pass rate.
      </p>
    </div>
  );
}
