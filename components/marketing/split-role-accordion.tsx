"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

const ROLES_DATA = {
  en: [
    {
      id: "principal",
      code: "01",
      role: "Principal",
      headline: "Complete administrative oversight for Classes 1 to 12.",
      desc: "Direct institutional operations across school and college wings — managing admissions, faculty schedules, academic performance, official notices, and audited governance logs.",
      highlights: ["School & College wings", "Admissions control", "Audit oversight"],
      metricLabel: "Grades Managed",
      metricValue: "1–12",
    },
    {
      id: "teacher",
      code: "02",
      role: "Teacher",
      headline: "Structured classroom attendance, coursework & grading.",
      desc: "Record daily section attendance, assign and review homework, follow published class routines, and submit examination marks accurately across assigned subjects.",
      highlights: ["Daily attendance", "Homework review", "Mark entry"],
      metricLabel: "Subjects Synced",
      metricValue: "Live",
    },
    {
      id: "accountant",
      code: "03",
      role: "Accountant",
      headline: "Accurate fee ledgers and verifiable financial receipts.",
      desc: "Administer tuition and term fee collections, generate standardized printable receipts, monitor outstanding balances, and record reversals with full accountability.",
      highlights: ["Standard receipts", "Due monitoring", "Audit-safe ledger"],
      metricLabel: "Collection Tracking",
      metricValue: "100%",
    },
    {
      id: "student",
      code: "04",
      role: "Student",
      headline: "Centralized access to routines, coursework & transcripts.",
      desc: "View class schedules from Primary through Higher Secondary, submit homework digitally, and access official GPA report cards and examination results securely.",
      highlights: ["Class routines", "GPA report cards", "Assignment portal"],
      metricLabel: "Academic Scale",
      metricValue: "5.00",
    },
    {
      id: "guardian",
      code: "05",
      role: "Guardian",
      headline: "Transparent visibility into student attendance & progress.",
      desc: "Monitor attendance records, academic results, fee payment status, and submit formal leave requests directly to institutional authorities online.",
      highlights: ["Attendance updates", "Leave applications", "Fee status"],
      metricLabel: "Portal Access",
      metricValue: "24/7",
    },
  ],
  bn: [
    {
      id: "principal",
      code: "০১",
      role: "প্রিন্সিপাল",
      headline: "১ম থেকে ১২শ শ্রেণি পর্যন্ত পূর্ণ প্রশাসনিক তত্ত্বাবধান।",
      desc: "স্কুল ও কলেজ উভয় শাখার দৈনন্দিন কার্যক্রম পরিচালনা করুন—ভর্তি প্রক্রিয়া, শিক্ষক সময়সূচি, একাডেমিক ফলাফল, অফিসিয়াল নোটিশ এবং অডিট লগ এক প্ল্যাটফর্ম থেকে।",
      highlights: ["স্কুল ও কলেজ শাখা", "ভর্তি ব্যবস্থাপনা", "অডিট তত্ত্বাবধান"],
      metricLabel: "পরিচালিত শ্রেণি",
      metricValue: "১–১২",
    },
    {
      id: "teacher",
      code: "০২",
      role: "শিক্ষক",
      headline: "সুশৃঙ্খল উপস্থিতি, হোমওয়ার্ক ও নম্বর এন্ট্রি।",
      desc: "প্রতিদিনের শাখাভিত্তিক উপস্থিতি গ্রহণ, হোমওয়ার্ক প্রদান ও মূল্যায়ন, প্রকাশিত ক্লাস রুটিন অনুসরণ এবং নির্ধারিত বিষয়ে পরীক্ষার নম্বর নির্ভুলভাবে দাখিল করুন।",
      highlights: ["দৈনিক উপস্থিতি", "হোমওয়ার্ক মূল্যায়ন", "নম্বর এন্ট্রি"],
      metricLabel: "বিষয় সিঙ্ক",
      metricValue: "লাইভ",
    },
    {
      id: "accountant",
      code: "০৩",
      role: "হিসাবরক্ষক",
      headline: "নির্ভুল ফি লেজার ও যাচাইযোগ্য আর্থিক রসিদ।",
      desc: "বেতন ও টার্ম ফি আদায়, প্রিন্টযোগ্য রসিদ তৈরি, বকেয়া হিসাব পর্যবেক্ষণ এবং পূর্ণ জবাবদিহিতাসহ রিভার্সাল ভাউচার সংরক্ষণ করুন।",
      highlights: ["মানসম্মত রসিদ", "বকেয়া পর্যবেক্ষণ", "অডিট-সেফ লেজার"],
      metricLabel: "আদায় ট্র্যাকিং",
      metricValue: "১০০%",
    },
    {
      id: "student",
      code: "০৪",
      role: "শিক্ষার্থী",
      headline: "রুটিন, অ্যাসাইনমেন্ট ও রিপোর্ট কার্ড এক জায়গায়।",
      desc: "প্রাথমিক থেকে উচ্চ মাধ্যমিক পর্যন্ত ক্লাস রুটিন দেখুন, অনলাইনে হোমওয়ার্ক জমা দিন এবং নিরাপদে অফিসিয়াল GPA রিপোর্ট কার্ড ও ফলাফল সংগ্রহ করুন।",
      highlights: ["ক্লাস রুটিন", "GPA রিপোর্ট কার্ড", "অ্যাসাইনমেন্ট পোর্টাল"],
      metricLabel: "একাডেমিক স্কেল",
      metricValue: "৫.০০",
    },
    {
      id: "guardian",
      code: "০৫",
      role: "অভিভাবক",
      headline: "শিক্ষার্থীর উপস্থিতি ও অগ্রগতির স্বচ্ছ তথ্য।",
      desc: "সন্তানের উপস্থিতির তথ্য, পরীক্ষার ফলাফল, ফি পরিশোধের অবস্থা দেখুন এবং সরাসরি অনলাইনে ছুটির আবেদন জমা দিন।",
      highlights: ["উপস্থিতির আপডেট", "ছুটির আবেদন", "ফি বিবরণী"],
      metricLabel: "পোর্টাল অ্যাক্সেস",
      metricValue: "২৪/৭",
    },
  ],
};

/**
 * Grapheme-safe TypewriterText so Bengali vowel signs (কার) & conjuncts (যুক্তবর্ণ)
 * never split awkwardly while typing.
 */
function TypewriterText({ text, speed = 14 }: { text: string; speed?: number }) {
  const graphemes = useMemo(() => {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const seg = new Intl.Segmenter(undefined, { granularity: "grapheme" });
      return Array.from(seg.segment(text), (s) => s.segment);
    }
    return Array.from(text);
  }, [text]);

  const [count, setCount] = useState(0);
  const done = count >= graphemes.length;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(graphemes.length);
      return;
    }

    setCount(0);
    let i = 0;

    const timer = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= graphemes.length) {
        window.clearInterval(timer);
      }
    }, speed);

    return () => window.clearInterval(timer);
  }, [graphemes, speed]);

  return (
    <span>
      {graphemes.slice(0, count).join("")}
      <span
        aria-hidden="true"
        className={cn(
          "ml-0.5 inline-block h-[1em] w-[2px] align-middle bg-[#90B96D]",
          done ? "animate-pulse opacity-50" : "opacity-100"
        )}
      />
    </span>
  );
}

/**
 * Pure editorial hairline-divided role accordion:
 * - Expands automatically on hover (plus click/focus for touch & keyboard)
 * - Types out the role description with a grapheme-safe Bengali/English typewriter
 */
export function SplitRoleAccordion() {
  const { locale } = useLanguage();
  const roles = ROLES_DATA[locale];
  const [activeId, setActiveId] = useState<string>(roles[0].id);

  return (
    <div className="border-t border-[#214A1E]/20 dark:border-[#E8EFE4]/20">
      {roles.map((item) => {
        const isOpen = activeId === item.id;

        return (
          <div
            key={item.id}
            onMouseEnter={() => setActiveId(item.id)}
            onClick={() => setActiveId(item.id)}
            className="parallax-role-row group cursor-pointer border-b border-[#214A1E]/20 transition-colors hover:bg-[#E8EFE4]/35 dark:border-[#E8EFE4]/20 dark:hover:bg-[#1A2A19]/40"
          >
            {/* Header Row */}
            <button
              type="button"
              aria-expanded={isOpen}
              onFocus={() => setActiveId(item.id)}
              onClick={(e) => {
                e.stopPropagation();
                setActiveId(item.id);
              }}
              className="flex w-full items-baseline justify-between gap-3 py-5 text-left sm:gap-4 sm:py-9"
            >
              <div className="flex min-w-0 items-baseline gap-3 sm:gap-12">
                <span
                  className={cn(
                    "font-mono text-[12px] font-bold tracking-[0.2em] transition-colors",
                    isOpen
                      ? "text-[#214A1E] dark:text-[#90B96D]"
                      : "text-[#4D5E4B] dark:text-[#A6B8A0]"
                  )}
                >
                  {item.code}
                </span>
                <span
                  className={cn(
                    "truncate text-[26px] font-black leading-none transition-all duration-300 sm:text-[52px] lg:text-[64px]",
                    locale === "en" && "tracking-[-0.04em]",
                    isOpen
                      ? "text-[#214A1E] dark:text-[#E8EFE4]"
                      : "text-[#214A1E]/38 group-hover:translate-x-2 group-hover:text-[#214A1E]/85 dark:text-[#E8EFE4]/35 dark:group-hover:text-[#E8EFE4]/80"
                  )}
                >
                  {item.role}
                </span>
              </div>

              <ArrowUpRight
                className={cn(
                  "h-7 w-7 shrink-0 transition-transform duration-300 sm:h-9 sm:w-9",
                  isOpen
                    ? "rotate-45 text-[#214A1E] dark:text-[#90B96D]"
                    : "text-[#214A1E]/35 group-hover:text-[#214A1E] dark:text-[#E8EFE4]/35"
                )}
                strokeWidth={1.75}
              />
            </button>

            {/* Open Typographic Detail with Grapheme-Safe Typewriter */}
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key={`${item.id}-${locale}-content`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-1 gap-4 pb-6 pl-0 pt-1 sm:gap-8 sm:pb-10 sm:pl-[74px] sm:pt-2 lg:grid-cols-12 lg:items-end lg:pl-[92px]">
                    <div className="lg:col-span-8">
                      <h3 className="max-w-2xl text-[17px] font-extrabold leading-[1.3] text-[#182317] sm:text-[26px] lg:text-[28px] dark:text-white">
                        {item.headline}
                      </h3>
                      <p className="mt-2 line-clamp-2 max-w-xl text-[13.5px] leading-[1.6] text-[#4D5E4B] sm:mt-3 sm:line-clamp-none sm:min-h-[3.4em] sm:text-[15px] sm:leading-[1.75] dark:text-[#A6B8A0]">
                        <TypewriterText key={`${item.id}-${locale}`} text={item.desc} />
                      </p>
                      <p className="mt-3 font-mono text-[11px] font-semibold text-[#335C30] sm:mt-5 sm:text-[12px] dark:text-[#90B96D]">
                        {item.highlights.join("  ·  ")}
                      </p>
                    </div>

                    <div className="hidden sm:block lg:col-span-4 lg:text-right">
                      <span className="block font-mono text-[11px] font-semibold uppercase text-[#4D5E4B] dark:text-[#A6B8A0]">
                        {item.metricLabel}
                      </span>
                      <span className="mt-1 block text-[46px] font-black leading-none text-[#214A1E] tabular-nums sm:text-[58px] dark:text-[#90B96D]">
                        {item.metricValue}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
