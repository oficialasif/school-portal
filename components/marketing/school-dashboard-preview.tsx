"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  GraduationCap,
  LayoutDashboard,
  ReceiptText,
  TrendingUp,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewTab = "overview" | "attendance" | "fees";

const TABS: { id: PreviewTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "attendance", label: "Attendance", icon: Users },
  { id: "fees", label: "Fee Ledger", icon: ReceiptText },
];

const ATTENDANCE_ROWS = [
  { name: "Farhan Ahmed", cls: "Class 10 · Science", status: "Present", pct: 96 },
  { name: "Nusrat Jahan", cls: "Class 10 · Science", status: "Present", pct: 98 },
  { name: "Tahmid Hasan", cls: "Class 9 · Commerce", status: "Late", pct: 89 },
  { name: "Sadia Islam", cls: "Class 8 · General", status: "Present", pct: 94 },
];

const FEE_ROWS = [
  { id: "INV-2041", student: "Farhan Ahmed", amount: "৳3,500", state: "Paid" },
  { id: "INV-2042", student: "Nusrat Jahan", amount: "৳3,500", state: "Paid" },
  { id: "INV-2043", student: "Mehedi Karim", amount: "৳2,800", state: "Pending" },
];

const BAR_HEIGHTS = [42, 64, 58, 76, 84, 72, 94];
const BAR_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SchoolDashboardPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTab>("overview");
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          rotateX: 11,
          scale: 0.94,
          y: 28,
          transformPerspective: 1200,
        },
        {
          rotateX: 0,
          scale: 1,
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            end: "top 34%",
            scrub: 0.65,
          },
        }
      );
    }, frameRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1120px] [perspective:1200px]">
      <div
        ref={frameRef}
        className="overflow-hidden rounded-[28px] border border-[#214A1E]/15 bg-white shadow-[0_36px_90px_-34px_rgba(33,74,30,0.34)] will-change-transform dark:border-[#E8EFE4]/15 dark:bg-[#162215]"
      >
        {/* Window Top Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#214A1E]/10 bg-[#E8EFE4]/70 px-5 py-3.5 dark:border-[#E8EFE4]/10 dark:bg-[#121C11]">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#214A1E]/25 dark:bg-[#E8EFE4]/25" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#90B96D]/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#214A1E]/60 dark:bg-[#90B96D]" />
            </div>
            <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#214A1E] dark:bg-[#1C2A1B] dark:text-[#E8EFE4]">
              <GraduationCap className="h-3.5 w-3.5" />
              portal.school.edu.bd
            </span>
          </div>

          {/* Interactive Tab Switcher */}
          <div
            role="tablist"
            aria-label="Dashboard preview tabs"
            className="inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-sm dark:bg-[#1D2B1B]"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                    isActive
                      ? "text-white dark:text-[#122111]"
                      : "text-[#4D5E4B] hover:text-[#214A1E] dark:text-[#A6B8A0] dark:hover:text-[#E8EFE4]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="preview-active-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#214A1E] dark:bg-[#90B96D]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Dashboard Body */}
        <div className="min-h-[300px] p-5 sm:p-7">
          <AnimatePresence mode="wait">
            {activeTab === "overview" && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 gap-5 lg:grid-cols-12"
              >
                {/* KPI Cards */}
                <div className="grid grid-cols-2 gap-3.5 lg:col-span-5">
                  <div className="rounded-2xl border border-[#214A1E]/10 bg-[#E8EFE4]/55 p-4 dark:border-[#E8EFE4]/10 dark:bg-[#1D2B1B]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4D5E4B] dark:text-[#A6B8A0]">
                      Active Students
                    </span>
                    <div className="mt-2 text-[30px] font-extrabold tracking-tight text-[#214A1E] tabular-nums dark:text-[#E8EFE4]">
                      1,248
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#335C30] dark:text-[#90B96D]">
                      <TrendingUp className="h-3 w-3" /> +4.2% this term
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[#214A1E]/10 bg-[#F7FAF5] p-4 dark:border-[#E8EFE4]/10 dark:bg-[#1A2718]">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4D5E4B] dark:text-[#A6B8A0]">
                      Attendance Today
                    </span>
                    <div className="mt-2 text-[30px] font-extrabold tracking-tight text-[#214A1E] tabular-nums dark:text-[#E8EFE4]">
                      96.4%
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#335C30] dark:text-[#90B96D]">
                      <CheckCircle2 className="h-3 w-3" /> Verified live
                    </span>
                  </div>
                  <div className="col-span-2 flex items-center justify-between rounded-2xl bg-[#214A1E] p-4 text-[#E8EFE4] dark:bg-[#90B96D] dark:text-[#122111]">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                        Monthly Fee Collection
                      </span>
                      <div className="mt-1 text-[26px] font-extrabold tracking-tight tabular-nums">
                        ৳18,45,000
                      </div>
                    </div>
                    <span className="rounded-full bg-[#E8EFE4]/15 px-3 py-1 text-[11px] font-semibold dark:bg-[#122111]/15">
                      92% Collected
                    </span>
                  </div>
                </div>

                {/* Weekly Attendance Bar Chart */}
                <div className="flex flex-col justify-between rounded-2xl border border-[#214A1E]/10 bg-[#F7FAF5] p-5 lg:col-span-7 dark:border-[#E8EFE4]/10 dark:bg-[#1A2718]">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-[14px] font-bold text-[#214A1E] dark:text-[#E8EFE4]">
                        Weekly Campus Attendance
                      </h4>
                      <p className="text-[12px] text-[#4D5E4B] dark:text-[#A6B8A0]">
                        All 24 active sections · Academic Year 2026
                      </p>
                    </div>
                    <span className="rounded-full bg-[#B6CBA5]/50 px-3 py-1 text-[11px] font-semibold text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]">
                      Live Sync
                    </span>
                  </div>

                  <div className="mt-6 flex h-[140px] items-end justify-between gap-2.5">
                    {BAR_HEIGHTS.map((h, i) => (
                      <div key={BAR_DAYS[i]} className="flex flex-1 flex-col items-center gap-2">
                        <div className="flex h-[112px] w-full items-end overflow-hidden rounded-xl bg-[#E8EFE4] dark:bg-[#121C11]">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${h}%` }}
                            transition={{
                              duration: 0.55,
                              delay: i * 0.045,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className={cn(
                              "w-full rounded-xl",
                              i === BAR_HEIGHTS.length - 1
                                ? "bg-[#214A1E] dark:bg-[#90B96D]"
                                : "bg-[#90B96D]/80 dark:bg-[#90B96D]/50"
                            )}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-medium text-[#4D5E4B] dark:text-[#A6B8A0]">
                          {BAR_DAYS[i]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "attendance" && (
              <motion.div
                key="attendance"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[520px] text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#214A1E]/10 text-[11px] uppercase tracking-wider text-[#4D5E4B] dark:border-[#E8EFE4]/10 dark:text-[#A6B8A0]">
                      <th className="pb-3 font-semibold">Student</th>
                      <th className="pb-3 font-semibold">Class & Section</th>
                      <th className="pb-3 font-semibold">Term Rate</th>
                      <th className="pb-3 text-right font-semibold">Today</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#214A1E]/10 dark:divide-[#E8EFE4]/10">
                    {ATTENDANCE_ROWS.map((row) => (
                      <tr key={row.name}>
                        <td className="py-3.5 font-semibold text-[#182317] dark:text-[#E8EFE4]">
                          {row.name}
                        </td>
                        <td className="py-3.5 text-[#4D5E4B] dark:text-[#A6B8A0]">{row.cls}</td>
                        <td className="py-3.5 font-mono font-semibold text-[#214A1E] tabular-nums dark:text-[#90B96D]">
                          {row.pct}%
                        </td>
                        <td className="py-3.5 text-right">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              row.status === "Present"
                                ? "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]"
                                : "bg-[#FFF3DC] text-[#9A6500] dark:bg-amber-500/15 dark:text-amber-300"
                            )}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </motion.div>
            )}

            {activeTab === "fees" && (
              <motion.div
                key="fees"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
              >
                {FEE_ROWS.map((fee) => (
                  <div
                    key={fee.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#214A1E]/10 bg-[#F7FAF5] p-5 dark:border-[#E8EFE4]/10 dark:bg-[#1A2718]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-[#4D5E4B] dark:text-[#A6B8A0]">
                        {fee.id}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          fee.state === "Paid"
                            ? "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#90B96D]"
                            : "bg-[#FFF3DC] text-[#9A6500] dark:bg-amber-500/15 dark:text-amber-300"
                        )}
                      >
                        {fee.state}
                      </span>
                    </div>
                    <div className="mt-5">
                      <div className="text-[13px] text-[#4D5E4B] dark:text-[#A6B8A0]">
                        {fee.student}
                      </div>
                      <div className="mt-1 text-[24px] font-extrabold text-[#214A1E] tabular-nums dark:text-[#E8EFE4]">
                        {fee.amount}
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
