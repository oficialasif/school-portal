"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  Receipt,
  School,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ==========================================================================
   1. VISION (#about) — Winding S-Curve Connected Circles
   ========================================================================== */
export function MobileVisionDiagram() {
  const { locale } = useLanguage();
  const bn = locale === "bn";

  const nodes = bn
    ? [
        {
          id: "primary",
          side: "left" as const,
          cx: 96,
          cy: 64,
          color: "#2B6B6E",
          title: "প্রাথমিক স্তর",
          sub: "১ম–৫ম শ্রেণি · হাজিরা ও মৌলিক মূল্যায়ন",
          icon: BookOpen,
        },
        {
          id: "secondary",
          side: "right" as const,
          cx: 244,
          cy: 178,
          color: "#214A1E",
          title: "মাধ্যমিক স্তর",
          sub: "৬ষ্ঠ–১০ম শ্রেণি · রুটিন, পরীক্ষা ও ফি",
          icon: School,
        },
        {
          id: "college",
          side: "left" as const,
          cx: 96,
          cy: 292,
          color: "#4F8342",
          title: "উচ্চ মাধ্যমিক",
          sub: "১১শ–১২শ শ্রেণি · বিভাগ ও ট্রান্সক্রিপ্ট",
          icon: GraduationCap,
        },
        {
          id: "core",
          side: "right" as const,
          cx: 244,
          cy: 406,
          color: "#1B5568",
          title: "একটি নিরাপদ কোর",
          sub: "স্বতন্ত্র ডেটা · লাইভ রিপোর্ট · যাচাইকৃত সনদ",
          icon: ShieldCheck,
        },
      ]
    : [
        {
          id: "primary",
          side: "left" as const,
          cx: 96,
          cy: 64,
          color: "#2B6B6E",
          title: "PRIMARY (1–5)",
          sub: "Daily attendance & early assessment",
          icon: BookOpen,
        },
        {
          id: "secondary",
          side: "right" as const,
          cx: 244,
          cy: 178,
          color: "#214A1E",
          title: "SECONDARY (6–10)",
          sub: "Routines, exams, GPA & fee ledgers",
          icon: School,
        },
        {
          id: "college",
          side: "left" as const,
          cx: 96,
          cy: 292,
          color: "#4F8342",
          title: "COLLEGE (11–12)",
          sub: "Academic streams & official transcripts",
          icon: GraduationCap,
        },
        {
          id: "core",
          side: "right" as const,
          cx: 244,
          cy: 406,
          color: "#1B5568",
          title: "UNIFIED CORE",
          sub: "Isolated data · Live reports · Verified docs",
          icon: ShieldCheck,
        },
      ];

  return (
    <div className="relative mx-auto mt-6 w-full max-w-[380px]">
      <div className="relative aspect-[340/470] w-full">
        <svg
          viewBox="0 0 340 470"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="scurve-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2B6B6E" />
              <stop offset="35%" stopColor="#214A1E" />
              <stop offset="68%" stopColor="#4F8342" />
              <stop offset="100%" stopColor="#1B5568" />
            </linearGradient>
            <filter id="medallion-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#152414" floodOpacity="0.18" />
            </filter>
          </defs>

          <path
            d="M 140 0 C 122 18, 96 34, 96 64 C 96 122, 244 120, 244 178 C 244 236, 96 234, 96 292 C 96 350, 244 348, 244 406 C 244 434, 218 452, 200 470"
            fill="none"
            stroke="url(#scurve-grad)"
            strokeWidth="28"
            strokeLinecap="round"
          />

          {nodes.map((n) => (
            <g key={n.id}>
              <circle cx={n.cx} cy={n.cy} r="53" fill={n.color} />
              <circle
                cx={n.cx}
                cy={n.cy}
                r="41"
                fill="#FFFFFF"
                filter="url(#medallion-shadow)"
              />
            </g>
          ))}
        </svg>

        {nodes.map((n, idx) => {
          const Icon = n.icon;
          const leftPercent = (n.cx / 340) * 100;
          const topPercent = (n.cy / 470) * 100;
          const textOnRight = n.side === "left";

          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.38, delay: idx * 0.08, ease: EASE }}
              className="pointer-events-none absolute inset-0"
            >
              <div
                style={{ left: `${leftPercent}%`, top: `${topPercent}%` }}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              >
                <Icon
                  className="h-8 w-8 sm:h-9 sm:w-9"
                  style={{ color: n.color }}
                  strokeWidth={1.7}
                />
              </div>

              <div
                style={{ top: `${topPercent}%` }}
                className={`absolute -translate-y-1/2 ${
                  textOnRight
                    ? "left-[48%] right-1 text-left"
                    : "left-1 right-[48%] text-right"
                }`}
              >
                <h3
                  className="text-[14px] font-extrabold leading-tight tracking-tight sm:text-[15.5px]"
                  style={{ color: n.color }}
                >
                  {n.title}
                </h3>
                <p className="mt-1 text-[12px] font-medium leading-[1.35] text-muted-foreground sm:text-[13px]">
                  {n.sub}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   2. ROLES (#roles) — Circular Petal Ring Infographic
   ========================================================================== */
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildRingSegmentPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function MobileRolesDiagram() {
  const { locale } = useLanguage();
  const bn = locale === "bn";

  const roles = bn
    ? [
        {
          id: "principal",
          label: "প্রিন্সিপাল",
          short: "ভর্তি, রুটিন ও পূর্ণ অডিট নিয়ন্ত্রণ",
          metric: "১–১২",
          color: "#214A1E",
          icon: UserCheck,
        },
        {
          id: "teacher",
          label: "শিক্ষক",
          short: "উপস্থিতি, হোমওয়ার্ক ও নম্বর এন্ট্রি",
          metric: "লাইভ",
          color: "#2B6B6E",
          icon: BookOpen,
        },
        {
          id: "accountant",
          label: "হিসাবরক্ষক",
          short: "ফি লেজার, বকেয়া ও রসিদ",
          metric: "১০০%",
          color: "#B46A28",
          icon: Wallet,
        },
        {
          id: "student",
          label: "শিক্ষার্থী",
          short: "রুটিন, অ্যাসাইনমেন্ট ও GPA কার্ড",
          metric: "৫.০০",
          color: "#538544",
          icon: GraduationCap,
        },
        {
          id: "guardian",
          label: "অভিভাবক",
          short: "উপস্থিতি আপডেট ও ছুটির আবেদন",
          metric: "২৪/৭",
          color: "#2A628F",
          icon: Users,
        },
      ]
    : [
        {
          id: "principal",
          label: "Principal",
          short: "Admissions, schedules & full audit control",
          metric: "1–12",
          color: "#214A1E",
          icon: UserCheck,
        },
        {
          id: "teacher",
          label: "Teacher",
          short: "Attendance, homework & mark entry",
          metric: "Live",
          color: "#2B6B6E",
          icon: BookOpen,
        },
        {
          id: "accountant",
          label: "Accountant",
          short: "Fee ledgers, dues & instant receipts",
          metric: "100%",
          color: "#B46A28",
          icon: Wallet,
        },
        {
          id: "student",
          label: "Student",
          short: "Routines, coursework & GPA cards",
          metric: "5.00",
          color: "#538544",
          icon: GraduationCap,
        },
        {
          id: "guardian",
          label: "Guardian",
          short: "Child progress & leave applications",
          metric: "24/7",
          color: "#2A628F",
          icon: Users,
        },
      ];

  const [activeId, setActiveId] = useState(roles[0].id);
  const activeRole = roles.find((r) => r.id === activeId) ?? roles[0];
  const scrollWrapRef = useRef<HTMLDivElement>(null);

  // Scroll-driven animation: center hub stays anchored while petals glide inward & lock
  const { scrollYProgress } = useScroll({
    target: scrollWrapRef,
    offset: ["start 92%", "center 52%"],
  });

  const hubScale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  const legendOpacity = useTransform(scrollYProgress, [0.45, 0.95], [0, 1]);
  const legendY = useTransform(scrollYProgress, [0.45, 0.95], [14, 0]);

  // Individual radial offsets so each wedge slides cleanly from outside toward center on scroll
  const w0x = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const w0y = useTransform(scrollYProgress, [0, 1], [-46, 0]);
  const w1x = useTransform(scrollYProgress, [0, 1], [54, 0]);
  const w1y = useTransform(scrollYProgress, [0, 1], [12, 0]);
  const w2x = useTransform(scrollYProgress, [0, 1], [32, 0]);
  const w2y = useTransform(scrollYProgress, [0, 1], [48, 0]);
  const w3x = useTransform(scrollYProgress, [0, 1], [-36, 0]);
  const w3y = useTransform(scrollYProgress, [0, 1], [48, 0]);
  const w4x = useTransform(scrollYProgress, [0, 1], [-54, 0]);
  const w4y = useTransform(scrollYProgress, [0, 1], [-18, 0]);
  const wedgeOffsets = [
    { x: w0x, y: w0y },
    { x: w1x, y: w1y },
    { x: w2x, y: w2y },
    { x: w3x, y: w3y },
    { x: w4x, y: w4y },
  ];
  const wedgeOpacity = useTransform(scrollYProgress, [0, 0.75], [0.3, 1]);

  const CX = 160;
  const CY = 160;
  const INNER_R = 88;
  const OUTER_R = 148;
  const STEP = 360 / roles.length;
  const GAP = 7;

  return (
    <div
      ref={scrollWrapRef}
      className="mx-auto flex w-full max-w-[380px] flex-col items-center"
    >
      <div className="relative aspect-square w-full max-w-[320px] sm:max-w-[360px]">
        <svg viewBox="0 0 320 320" className="h-full w-full overflow-visible">
          <defs>
            <filter id="hub-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#152414" floodOpacity="0.18" />
            </filter>
          </defs>

          {roles.map((role, idx) => {
            const start = idx * STEP + GAP / 2;
            const end = (idx + 1) * STEP - GAP / 2;
            const isActive = role.id === activeId;
            const d = buildRingSegmentPath(
              CX,
              CY,
              isActive ? INNER_R - 4 : INNER_R,
              isActive ? OUTER_R + 7 : OUTER_R,
              start,
              end
            );

            return (
              <motion.path
                key={role.id}
                d={d}
                fill={role.color}
                stroke={role.color}
                strokeWidth="12"
                strokeLinejoin="round"
                style={{
                  x: wedgeOffsets[idx].x,
                  y: wedgeOffsets[idx].y,
                  opacity: isActive ? wedgeOpacity : 0.84,
                }}
                onClick={() => setActiveId(role.id)}
                className="cursor-pointer transition-all duration-200"
              />
            );
          })}

          <motion.g style={{ scale: hubScale, transformOrigin: "160px 160px" }}>
            <circle cx={CX} cy={CY} r="76" className="fill-card" filter="url(#hub-shadow)" />
            <circle
              cx={CX}
              cy={CY}
              r="70"
              fill="none"
              stroke={activeRole.color}
              strokeOpacity="0.18"
              strokeWidth="2"
            />
          </motion.g>
        </svg>

        {roles.map((role, idx) => {
          const Icon = role.icon;
          const midDeg = idx * STEP + STEP / 2;
          const isActive = role.id === activeId;
          const pos = polarToCartesian(CX, CY, isActive ? 120 : 118, midDeg);
          return (
            <motion.button
              key={role.id}
              type="button"
              aria-label={role.label}
              onClick={() => setActiveId(role.id)}
              style={{
                left: `${(pos.x / 320) * 100}%`,
                top: `${(pos.y / 320) * 100}%`,
                x: wedgeOffsets[idx].x,
                y: wedgeOffsets[idx].y,
                opacity: wedgeOpacity,
              }}
              className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white transition-transform active:scale-90"
            >
              <Icon
                className={isActive ? "h-7 w-7" : "h-6 w-6"}
                strokeWidth={isActive ? 2.2 : 1.9}
              />
            </motion.button>
          );
        })}

        <motion.div
          style={{ scale: hubScale }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeRole.id}-${locale}`}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="flex w-[124px] flex-col items-center px-1 text-center"
            >
              <span
                className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
                style={{ color: activeRole.color }}
              >
                {activeRole.metric}
              </span>
              <span className="mt-0.5 text-[16px] font-black leading-tight text-foreground sm:text-[18px]">
                {activeRole.label}
              </span>
              <span className="mt-1 text-[11px] font-medium leading-[1.3] text-muted-foreground">
                {activeRole.short}
              </span>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      <motion.div
        style={{ opacity: legendOpacity, y: legendY }}
        className="mt-4 flex flex-wrap items-center justify-center gap-2"
      >
        {roles.map((role) => {
          const isActive = role.id === activeId;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => setActiveId(role.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition-all active:scale-95 ${
                isActive
                  ? "border-transparent text-white shadow-sm"
                  : "border-border bg-card text-foreground"
              }`}
              style={isActive ? { backgroundColor: role.color } : undefined}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: isActive ? "#FFFFFF" : role.color }}
              />
              {role.label}
            </button>
          );
        })}
      </motion.div>
    </div>
  );
}

/* ==========================================================================
   3. PLATFORM (#highlights) — Wavy Petal Ribbon Style
   ========================================================================== */
export function MobilePlatformDiagram() {
  const { locale } = useLanguage();
  const bn = locale === "bn";

  const items = bn
    ? [
        {
          id: "01",
          title: "অনলাইন ভর্তি",
          sub: "আবেদন ও ট্র্যাকিং কোড",
          color: "#D94352",
          icon: ClipboardList,
          href: "/admissions/track",
          cta: "ট্র্যাক",
        },
        {
          id: "02",
          title: "উপস্থিতি ও রুটিন",
          sub: "দৈনিক হাজিরা ও সময়সূচি",
          color: "#EB6534",
          icon: CalendarCheck,
        },
        {
          id: "03",
          title: "পরীক্ষা ও GPA",
          sub: "স্বয়ংক্রিয় গ্রেডিং কার্ড",
          color: "#6F3E8E",
          icon: GraduationCap,
        },
        {
          id: "04",
          title: "ফি ও রসিদ",
          sub: "বকেয়া ও অডিট লেজার",
          color: "#3F9FA8",
          icon: Receipt,
        },
        {
          id: "05",
          title: "সনদ যাচাইকরণ",
          sub: "পাবলিক ভেরিফিকেশন",
          color: "#357AA8",
          icon: FileCheck2,
          href: "/verify",
          cta: "যাচাই",
        },
      ]
    : [
        {
          id: "01",
          title: "Admissions",
          sub: "Apply & track online",
          color: "#D94352",
          icon: ClipboardList,
          href: "/admissions/track",
          cta: "Track",
        },
        {
          id: "02",
          title: "Attendance",
          sub: "Daily roll & timetables",
          color: "#EB6534",
          icon: CalendarCheck,
        },
        {
          id: "03",
          title: "Exams & GPA",
          sub: "Auto grading & transcripts",
          color: "#6F3E8E",
          icon: GraduationCap,
        },
        {
          id: "04",
          title: "Fee Ledger",
          sub: "Dues, receipts & audit",
          color: "#3F9FA8",
          icon: Receipt,
        },
        {
          id: "05",
          title: "Verify Docs",
          sub: "Public doc verification",
          color: "#357AA8",
          icon: FileCheck2,
          href: "/verify",
          cta: "Verify",
        },
      ];

  const PETAL_PATH =
    "M 18 14 Q 50 2 82 14 Q 98 20 96 52 Q 94 86 68 92 Q 50 96 32 92 Q 6 86 4 52 Q 2 20 18 14 Z";

  return (
    <div className="mx-auto w-full max-w-[430px] py-2">
      <div className="flex flex-col">
        {items.map((item, idx) => {
          const Icon = item.icon;
          const petalOnLeft = idx % 2 === 0;
          const tiltDeg = petalOnLeft ? -12 + (idx === 2 ? 4 : 0) : 12;

          const petalNode = (
            <div className="relative h-[86px] w-[86px] shrink-0 sm:h-[96px] sm:w-[96px]">
              <svg
                viewBox="0 0 100 100"
                className="h-full w-full drop-shadow-[0_10px_18px_rgba(21,36,20,0.2)]"
                style={{ transform: `rotate(${tiltDeg}deg)` }}
                aria-hidden="true"
              >
                <path d={PETAL_PATH} fill={item.color} />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-white">
                <Icon className="h-8 w-8 sm:h-9 sm:w-9" strokeWidth={1.9} />
              </div>
            </div>
          );

          const curlyArrow = (
            <svg
              viewBox="0 0 58 28"
              className="h-6 w-12 shrink-0 text-foreground/65 sm:h-7 sm:w-14"
              style={petalOnLeft ? undefined : { transform: "scaleX(-1)" }}
              aria-hidden="true"
            >
              <path
                d="M 2 18 C 12 24, 22 4, 28 8 C 34 12, 26 24, 22 18 C 18 12, 32 4, 52 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M 46 8 L 53 14.5 L 45 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          );

          const labelBlock = (
            <div
              className={`min-w-0 flex-1 ${
                petalOnLeft ? "text-left" : "text-right"
              }`}
            >
              <div
                className="text-[16px] font-black leading-tight tracking-[-0.02em] sm:text-[18px]"
                style={{ color: item.color }}
              >
                {item.title}
              </div>
              <p className="mt-1 text-[12.5px] font-medium leading-snug text-muted-foreground sm:text-[13.5px]">
                {item.sub}
              </p>
              {item.href && (
                <Link
                  href={item.href}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white transition-transform active:scale-95"
                  style={{ backgroundColor: item.color }}
                >
                  {item.cta}
                  <ArrowUpRight className="h-3 w-3" strokeWidth={2.5} />
                </Link>
              )}
            </div>
          );

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.36, delay: idx * 0.06, ease: EASE }}
              className={`flex items-center gap-2.5 sm:gap-4 ${
                idx > 0 ? "-mt-3 sm:-mt-4" : ""
              } ${petalOnLeft ? "flex-row" : "flex-row-reverse"}`}
            >
              {petalNode}
              {curlyArrow}
              {labelBlock}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   4. DESKTOP MANDATE (#about) — Full-Width Horizontal S-Curve Flow Chart
      Matches the mobile S-Curve diagram cleanly across desktop (lg+)
   ========================================================================== */
export function DesktopMandateGraphic() {
  const { locale } = useLanguage();
  const bn = locale === "bn";

  const nodes = bn
    ? [
        {
          id: "primary",
          pos: "bottom" as const,
          cx: 130,
          cy: 150,
          color: "#2B6B6E",
          title: "প্রাথমিক স্তর",
          range: "১ম–৫ম শ্রেণি",
          sub: "হাজিরা ও মৌলিক মূল্যায়ন",
          icon: BookOpen,
        },
        {
          id: "secondary",
          pos: "top" as const,
          cx: 390,
          cy: 220,
          color: "#214A1E",
          title: "মাধ্যমিক স্তর",
          range: "৬ষ্ঠ–১০ম শ্রেণি",
          sub: "রুটিন, পরীক্ষা, GPA ও ফি",
          icon: School,
        },
        {
          id: "college",
          pos: "bottom" as const,
          cx: 650,
          cy: 150,
          color: "#4F8342",
          title: "উচ্চ মাধ্যমিক",
          range: "১১শ–১২শ শ্রেণি",
          sub: "বিভাগ ও অফিসিয়াল ট্রান্সক্রিপ্ট",
          icon: GraduationCap,
        },
        {
          id: "core",
          pos: "top" as const,
          cx: 910,
          cy: 220,
          color: "#1B5568",
          title: "একটি নিরাপদ কোর",
          range: "১০০% স্বতন্ত্র",
          sub: "লাইভ রিপোর্ট ও যাচাইকৃত সনদ",
          icon: ShieldCheck,
        },
      ]
    : [
        {
          id: "primary",
          pos: "bottom" as const,
          cx: 130,
          cy: 150,
          color: "#2B6B6E",
          title: "PRIMARY",
          range: "Class 1–5",
          sub: "Daily attendance & early assessment",
          icon: BookOpen,
        },
        {
          id: "secondary",
          pos: "top" as const,
          cx: 390,
          cy: 220,
          color: "#214A1E",
          title: "SECONDARY",
          range: "Class 6–10",
          sub: "Routines, exams, GPA & fee ledgers",
          icon: School,
        },
        {
          id: "college",
          pos: "bottom" as const,
          cx: 650,
          cy: 150,
          color: "#4F8342",
          title: "COLLEGE",
          range: "Class 11–12",
          sub: "Academic streams & official transcripts",
          icon: GraduationCap,
        },
        {
          id: "core",
          pos: "top" as const,
          cx: 910,
          cy: 220,
          color: "#1B5568",
          title: "UNIFIED CORE",
          range: "100% Isolated",
          sub: "Live reports & verified certificates",
          icon: ShieldCheck,
        },
      ];

  return (
    <div className="mx-auto w-full max-w-[1040px]">
      <div className="relative aspect-[1040/370] w-full">
        {/* Continuous Horizontal Gradient S-Curve SVG Track */}
        <svg
          viewBox="0 0 1040 370"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="desktop-scurve-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2B6B6E" />
              <stop offset="33%" stopColor="#214A1E" />
              <stop offset="66%" stopColor="#4F8342" />
              <stop offset="100%" stopColor="#1B5568" />
            </linearGradient>
            <filter id="desktop-medallion-shadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#152414" floodOpacity="0.16" />
            </filter>
          </defs>

          <path
            d="M 10 150 L 130 150 C 260 150, 260 220, 390 220 C 520 220, 520 150, 650 150 C 780 150, 780 220, 910 220 L 1030 220"
            fill="none"
            stroke="url(#desktop-scurve-grad)"
            strokeWidth="30"
            strokeLinecap="round"
          />

          {nodes.map((n) => (
            <g key={n.id}>
              <circle cx={n.cx} cy={n.cy} r="62" fill={n.color} />
              <circle
                cx={n.cx}
                cy={n.cy}
                r="48"
                fill="#FFFFFF"
                filter="url(#desktop-medallion-shadow)"
              />
            </g>
          ))}
        </svg>

        {/* Icons centered inside white circles + Alternating top/bottom text labels */}
        {nodes.map((n, idx) => {
          const Icon = n.icon;
          const leftPct = (n.cx / 1040) * 100;
          const topPct = (n.cy / 370) * 100;
          const labelBelow = n.pos === "bottom";

          return (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: labelBelow ? 14 : -14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.42, delay: idx * 0.08, ease: EASE }}
              className="pointer-events-none absolute inset-0"
            >
              {/* Medallion Icon */}
              <div
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              >
                <Icon
                  className="h-10 w-10"
                  style={{ color: n.color }}
                  strokeWidth={1.75}
                />
              </div>

              {/* Clean Alternating Text Label */}
              <div
                style={{
                  left: `${leftPct}%`,
                  top: labelBelow
                    ? `calc(${topPct}% + 78px)`
                    : `calc(${topPct}% - 150px)`,
                }}
                className="absolute w-[220px] -translate-x-1/2 text-center"
              >
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold text-white"
                  style={{ backgroundColor: n.color }}
                >
                  {n.range}
                </span>
                <h3
                  className="mt-1.5 text-[17px] font-black leading-tight tracking-tight"
                  style={{ color: n.color }}
                >
                  {n.title}
                </h3>
                <p className="mt-1 text-[13px] font-medium leading-snug text-muted-foreground">
                  {n.sub}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
