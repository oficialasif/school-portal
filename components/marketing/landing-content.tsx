"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link000 } from "@/components/ui/skiper-ui/skiper40";
import {
  CurtainFooter,
  CurtainRevealStage,
} from "@/components/marketing/curtain-footer";
import { SplitRoleAccordion } from "@/components/marketing/split-role-accordion";
import { LogoCutoutReveal } from "@/components/shared/logo-cutout-reveal";
import { SmoothScroll } from "@/components/shared/smooth-scroll";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { NavbarSchoolSearch } from "@/components/shared/navbar-school-search";
import {
  MagneticWrap,
  ScrollDrawRail,
  ScrollScrubText,
} from "@/components/shared/gsap-effects";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

type NavSectionId = "home" | "about" | "roles" | "highlights";

const NAV_ITEMS: { id: NavSectionId; href: string; label: string }[] = [
  { id: "home", href: "#home", label: "Home" },
  { id: "about", href: "#about", label: "Vision" },
  { id: "roles", href: "#roles", label: "Roles" },
  { id: "highlights", href: "#highlights", label: "Platform" },
];

export function LandingContent({ siteName }: { siteName: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { locale, t } = useLanguage();
  const bn = locale === "bn";
  const [activeNav, setActiveNav] = useState<NavSectionId>("home");
  const navLabels: Record<NavSectionId, string> = {
    home: bn ? "হোম" : "Home",
    about: bn ? "লক্ষ্য" : "Vision",
    roles: bn ? "পোর্টালসমূহ" : "Roles",
    highlights: bn ? "প্ল্যাটফর্ম" : "Platform",
  };
  const [navVisible, setNavVisible] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const sectionIds: NavSectionId[] = ["about", "roles", "highlights"];
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const delta = scrollY - lastScrollY;

      if (scrollY < 80) {
        setNavVisible(true);
      } else if (delta > 4) {
        // Scrolling down → hide navbar
        setNavVisible(false);
      } else if (delta < -4) {
        // Scrolling up → show navbar
        setNavVisible(true);
      }
      lastScrollY = scrollY;

      if (scrollY < 180) {
        setActiveNav("home");
        return;
      }
      const viewportAnchor = scrollY + window.innerHeight * 0.3;
      let current: NavSectionId = "home";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= viewportAnchor) {
          current = id;
        }
      }
      setActiveNav(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 34,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // 1. Multi-layer Hero Parallax
      gsap.to(".parallax-hero-bg-word", {
        xPercent: -12,
        ease: "none",
        scrollTrigger: {
          trigger: ".gsap-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });

      gsap.to(".parallax-hero-copy", {
        yPercent: -18,
        ease: "none",
        scrollTrigger: {
          trigger: ".gsap-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.55,
        },
      });

      gsap.to(".parallax-hero-media", {
        yPercent: 14,
        scale: 1.045,
        ease: "none",
        scrollTrigger: {
          trigger: ".gsap-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.7,
        },
      });

      // 2. Scroll-linked horizontal kinetic marquee strip
      gsap.fromTo(
        ".parallax-marquee-track",
        { xPercent: 0 },
        {
          xPercent: -24,
          ease: "none",
          scrollTrigger: {
            trigger: ".parallax-marquee-strip",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.55,
          },
        }
      );

      // 3. Philosophy background ghost numeral parallax
      gsap.fromTo(
        ".parallax-ghost-num",
        { y: 70 },
        {
          y: -70,
          ease: "none",
          scrollTrigger: {
            trigger: "#about",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.7,
          },
        }
      );

      // 4. Giant section watermarks drifting horizontally on scroll
      gsap.to(".parallax-roles-bg-word", {
        xPercent: 10,
        ease: "none",
        scrollTrigger: {
          trigger: "#roles",
          start: "top bottom",
          end: "bottom top",
          scrub: 0.7,
        },
      });

      gsap.to(".parallax-trust-bg-word", {
        xPercent: -10,
        ease: "none",
        scrollTrigger: {
          trigger: "#highlights",
          start: "top bottom",
          end: "bottom top",
          scrub: 0.7,
        },
      });

      // Staggered editorial role rows parallax drift
      gsap.from(".parallax-role-row", {
        y: 34,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#roles",
          start: "top 80%",
          once: true,
        },
      });

      // 5. Cardless typographic feature rows counter-parallax
      gsap.utils.toArray<HTMLElement>(".parallax-typo-row").forEach((row, i) => {
        gsap.fromTo(
          row,
          { y: i % 2 === 0 ? 32 : 52 },
          {
            y: i % 2 === 0 ? -18 : -28,
            ease: "none",
            scrollTrigger: {
              trigger: row,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.65,
            },
          }
        );
      });

      // 6. Staggered reveal + subtle depth for 3-step onboarding items
      gsap.utils.toArray<HTMLElement>(".parallax-step-card").forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 36 + i * 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ".parallax-steps-wrap",
              start: "top 85%",
              once: true,
            },
          }
        );
      });

      // 7. Full-bleed CTA display headline drift
      gsap.fromTo(
        ".parallax-cta-text",
        { xPercent: -4, y: 26 },
        {
          xPercent: 0,
          y: -14,
          ease: "none",
          scrollTrigger: {
            trigger: ".parallax-cta-section",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: NavSectionId
  ) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    setActiveNav(id);

    const smoother = ScrollSmoother.get();
    if (smoother) {
      smoother.scrollTo(el, true, id === "home" ? "top 0px" : "top 72px");
      return;
    }

    const top = id === "home" ? 0 : Math.max(0, el.offsetTop - 72);
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <>
      {/* First-visit GSAP Graduation Cap Logo Cutout Reveal */}
      <LogoCutoutReveal siteName={siteName} />

      {/* Top Scroll Progress Bar */}
      <motion.div
        style={{ scaleX }}
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#214A1E] dark:bg-[#90B96D]"
      />

      {/* Floating Pill Navbar — hides on scroll down, shows on scroll up */}
      <motion.header
        initial={false}
        animate={{
          y: navVisible ? 0 : -110,
          opacity: navVisible ? 1 : 0,
        }}
        transition={{ duration: 0.32, ease: EASE }}
        className="pointer-events-none fixed inset-x-0 top-4 z-40 px-4 sm:px-8"
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3">
          <motion.div
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="pointer-events-auto"
          >
            <Link href="/" className="inline-flex items-center">
              <BrandWordmark siteName={siteName} iconSize={32} />
            </Link>
          </motion.div>

          <nav
            aria-label="Primary"
            className="pointer-events-auto hidden items-center gap-1 rounded-full border border-[#214A1E]/12 bg-[#E8EFE4]/88 p-1.5 shadow-[0_12px_34px_-14px_rgba(33,74,30,0.28)] backdrop-blur-md md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <Link000
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className={cn(
                    "relative rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors",
                    isActive
                      ? "text-[#E8EFE4]"
                      : "text-[#214A1E] hover:text-[#152414]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="home-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[#214A1E]"
                    />
                  )}
                  {navLabels[item.id]}
                </Link000>
              );
            })}
          </nav>

          <div className="pointer-events-auto flex items-center gap-3">
            <motion.div
              whileHover={{ scale: 1.08, y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 460, damping: 24 }}
            >
              <NavbarSchoolSearch />
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.06, y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: "spring", stiffness: 460, damping: 24 }}
            >
              <LanguageSwitcher />
            </motion.div>
            <MagneticWrap strength={0.18}>
              <motion.div
                whileHover={{ scale: 1.045, y: -1 }}
                whileTap={{ scale: 0.96, y: 0 }}
                transition={{ type: "spring", stiffness: 460, damping: 24 }}
              >
                <Link
                  href="/login"
                  className="group relative inline-flex h-10 items-center justify-center overflow-hidden rounded-full bg-[#214A1E] px-6 text-[13px] font-bold tracking-[-0.01em] text-[#E8EFE4] shadow-[0_12px_28px_-12px_rgba(33,74,30,0.55)] transition-colors duration-200 hover:bg-[#335C30]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#E8EFE4]/25 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-full"
                  />
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#90B96D] transition-transform duration-300 group-hover:scale-125" />
                    {t("signIn")}
                  </span>
                </Link>
              </motion.div>
            </MagneticWrap>
          </div>
        </div>
      </motion.header>

      <CurtainRevealStage siteName={siteName} />

      <SmoothScroll>
        <div
          ref={containerRef}
          className="relative z-10 flex min-h-screen flex-col transition-colors"
        >
          <main className="relative z-10 flex-1 bg-background">
            {/* 1. CLEAN EDITORIAL MATCHA-SAGE HERO — Fits 100svh cleanly with bottom marquee strip visible */}
            <section
              id="home"
              className="gsap-hero relative flex min-h-[calc(100svh-50px)] flex-col justify-end overflow-hidden bg-[#B6CBA5] pt-20 dark:bg-[#152214] sm:pt-24"
            >
              {/* Subtle Architectural Watermark drifting horizontally on scroll */}
              <div
                aria-hidden="true"
                className="parallax-hero-bg-word pointer-events-none absolute -left-8 bottom-8 z-0 select-none whitespace-nowrap font-sans text-[clamp(5.5rem,18vw,17rem)] font-black leading-none tracking-[-0.05em] text-[#214A1E]/[0.06] will-change-transform dark:text-[#E8EFE4]/[0.04]"
              >
                SCHOOL PORTAL · SCHOOL PORTAL
              </div>

              <div className="relative z-10 mx-auto grid w-full max-w-[1280px] grid-cols-1 items-end gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-8">
                {/* Left Editorial Typography */}
                <div className="parallax-hero-copy pb-10 text-left will-change-transform lg:col-span-6 lg:pb-16">
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.22em] text-[#214A1E]/85 dark:text-[#90B96D]"
                  >
                    {bn
                      ? "স্কুল ও কলেজ ম্যানেজমেন্ট সিস্টেম · ১ম–১২শ শ্রেণি"
                      : "School & College Management System · Class 1–12"}
                  </motion.p>

                  <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.05, ease: EASE }}
                    className="mt-5 text-[42px] font-black leading-[1.08] tracking-[-0.03em] text-[#214A1E] sm:text-[58px] lg:text-[66px] dark:text-[#E8EFE4]"
                  >
                    {bn ? "সমন্বিত প্রাতিষ্ঠানিক" : "Unified Academic"}
                    <br />
                    <span className="text-white dark:text-[#90B96D]">
                      {bn ? "শিক্ষা ব্যবস্থাপনা।" : "Administration."}
                    </span>
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.12, ease: EASE }}
                    className="mt-6 max-w-md text-[15.5px] leading-[1.78] text-[#214A1E]/85 dark:text-[#E8EFE4]/80"
                  >
                    {bn
                      ? "১ম থেকে ১২শ শ্রেণি পর্যন্ত স্কুল ও কলেজের জন্য নির্মিত একটি নিরাপদ ডিজিটাল প্ল্যাটফর্ম—যেখানে ভর্তি, দৈনিক উপস্থিতি, পরীক্ষা, ফি হিসাব এবং যাচাইকৃত একাডেমিক রেকর্ড এক জায়গায় পরিচালিত হয়।"
                      : "A secure digital platform built for both Schools and Colleges from Class 1 to Class 12 — centralizing admissions, daily attendance, examinations, fee management, and verified academic records."}
                  </motion.p>

                  {/* Hairline Architectural Stat Row (zero circles, zero boxes) */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2, ease: EASE }}
                    className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-[#214A1E]/18 pt-6 dark:border-[#E8EFE4]/15"
                  >
                    {(bn
                      ? [
                          { value: "১–১২", label: "শ্রেণি সমর্থিত" },
                          { value: "১০০%", label: "স্বতন্ত্র ডেটা নিরাপত্তা" },
                          { value: "৬+", label: "প্রাতিষ্ঠানিক পোর্টাল" },
                        ]
                      : [
                          { value: "1–12", label: "Classes Supported" },
                          { value: "100%", label: "Tenant Isolation" },
                          { value: "6+", label: "Institutional Roles" },
                        ]
                    ).map((stat) => (
                      <div key={stat.label}>
                        <div className="text-[24px] font-black tracking-tight text-[#214A1E] tabular-nums dark:text-[#E8EFE4]">
                          {stat.value}
                        </div>
                        <div className="mt-0.5 text-[11.5px] font-semibold text-[#214A1E]/70 dark:text-[#A6B8A0]">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </div>

                {/* Right Seamless Cutout Image — Parallax depth on scroll */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.1, ease: EASE }}
                  className="parallax-hero-media relative flex items-end justify-center will-change-transform lg:col-span-6 lg:justify-end"
                >
                  <div className="relative w-full max-w-[540px]">
                    <Image
                      src="/images/hero-students.png"
                      alt="High school students holding books"
                      width={914}
                      height={717}
                      priority
                      className="block h-auto w-full object-contain drop-shadow-[0_24px_44px_rgba(33,74,30,0.16)]"
                    />
                  </div>
                </motion.div>
              </div>
            </section>

            {/* Scroll-Linked Kinetic Marquee Strip */}
            <div
              aria-hidden="true"
              className="parallax-marquee-strip relative overflow-hidden border-y border-[#214A1E]/15 bg-[#214A1E] py-4 text-[#E8EFE4]"
            >
              <div className="parallax-marquee-track flex w-max items-center gap-10 whitespace-nowrap font-mono text-[12px] font-bold uppercase tracking-[0.26em] will-change-transform">
                {(bn
                  ? [
                      "প্রাথমিক (১ম–৫ম শ্রেণি)",
                      "মাধ্যমিক (৬ষ্ঠ–১০ম শ্রেণি)",
                      "উচ্চ মাধ্যমিক (১১শ–১২শ শ্রেণি)",
                      "অনলাইন ভর্তি",
                      "দৈনিক উপস্থিতি",
                      "পরীক্ষা ও GPA",
                      "ফি লেজার ও রসিদ",
                      "ডকুমেন্ট যাচাই",
                      "প্রাথমিক (১ম–৫ম শ্রেণি)",
                      "মাধ্যমিক (৬ষ্ঠ–১০ম শ্রেণি)",
                      "উচ্চ মাধ্যমিক (১১শ–১২শ শ্রেণি)",
                      "অনলাইন ভর্তি",
                    ]
                  : [
                      "Primary (Class 1–5)",
                      "Secondary (Class 6–10)",
                      "Higher Secondary (Class 11–12)",
                      "Online Admissions",
                      "Attendance Records",
                      "Examinations & GPA",
                      "Fee Ledgers & Receipts",
                      "Document Verification",
                      "Primary (Class 1–5)",
                      "Secondary (Class 6–10)",
                      "Higher Secondary (Class 11–12)",
                      "Online Admissions",
                      "Attendance Records",
                      "Examinations & GPA",
                    ]
                ).map((label, idx) => (
                  <span key={`${label}-${idx}`} className="inline-flex items-center gap-10">
                    <span>{label}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#90B96D]" />
                  </span>
                ))}
              </div>
            </div>

            {/* 2. EDITORIAL SCRUB STATEMENT — Full-canvas bold typography with parallax numeral */}
            <section
              id="about"
              className="relative overflow-hidden border-b border-[#214A1E]/15 bg-background"
            >
              <span
                aria-hidden="true"
                className="parallax-ghost-num pointer-events-none absolute -right-6 top-6 select-none font-sans text-[clamp(10rem,28vw,26rem)] font-black leading-none tracking-[-0.06em] text-[#214A1E]/[0.045] will-change-transform dark:text-[#E8EFE4]/[0.04]"
              >
                01
              </span>

              <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-28 sm:px-8 lg:py-36">
                <p className="font-mono text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#335C30] dark:text-[#90B96D]">
                  {bn ? "প্রাতিষ্ঠানিক লক্ষ্য" : "Institutional Mandate"}
                </p>
                <h2 className="mt-7 max-w-5xl text-[30px] font-black leading-[1.24] text-[#182317] sm:text-[44px] lg:text-[54px] dark:text-[#E8EFE4]">
                  <ScrollScrubText
                    text={
                      bn
                        ? "প্রাথমিক, মাধ্যমিক ও উচ্চ মাধ্যমিক পর্যায়ের শিক্ষা প্রতিষ্ঠানগুলোর ব্যবস্থাপনাকে আধুনিক করতে নির্মিত—১ম থেকে ১২শ শ্রেণি পর্যন্ত স্কুল ও কলেজ পরিচালনার একক, স্বচ্ছ ও নির্ভরযোগ্য প্ল্যাটফর্ম।"
                        : "Designed to modernize educational governance across Primary, Secondary, and Higher Secondary institutions — uniting Schools and Colleges from Class 1 to Class 12 on one accountable platform."
                    }
                  />
                </h2>
              </div>
            </section>

            {/* 3. ROLES — Pure Hairline Editorial Typography (Zero cards, zero containers) */}
            <section
              id="roles"
              className="relative overflow-hidden border-b border-[#214A1E]/15 bg-[#F7FAF5] dark:bg-[#0F170E]"
            >
              <div
                aria-hidden="true"
                className="parallax-roles-bg-word pointer-events-none absolute -left-24 top-10 z-0 select-none whitespace-nowrap font-sans text-[clamp(7rem,22vw,20rem)] font-black leading-none tracking-[-0.06em] text-[#214A1E]/[0.035] will-change-transform dark:text-[#E8EFE4]/[0.03]"
              >
                ROLES · PORTAL · ROLES
              </div>
              <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-24 sm:px-8 lg:py-32">
                <div className="mb-14 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                  <div>
                    <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#335C30] dark:text-[#90B96D]">
                      {bn ? "প্রাতিষ্ঠানিক পরিচালনা" : "Institutional Governance"}
                    </span>
                    <h2 className="mt-3 text-[36px] font-black leading-[1.12] text-[#214A1E] sm:text-[52px] dark:text-[#E8EFE4]">
                      {bn ? "নির্ধারিত পোর্টালসমূহ।" : "Dedicated Portals."}
                    </h2>
                  </div>
                  <p className="max-w-xs text-[14.5px] leading-relaxed text-muted-foreground">
                    {bn
                      ? "স্কুল ও কলেজ শাখায় প্রতিটি রোলের দায়িত্ব জানতে যেকোনো রোলের ওপর মাউস রাখুন।"
                      : "Hover over any role to review its operational responsibilities across School and College units."}
                  </p>
                </div>

                <SplitRoleAccordion />
              </div>
            </section>

            {/* 4. PLATFORM HIGHLIGHTS — Cardless Architectural Typography Rows with Parallax */}
            <section
              id="highlights"
              className="relative overflow-hidden border-b border-[#214A1E]/15 bg-background"
            >
              <div
                aria-hidden="true"
                className="parallax-trust-bg-word pointer-events-none absolute -right-12 top-16 z-0 select-none whitespace-nowrap font-sans text-[clamp(7rem,22vw,20rem)] font-black leading-none tracking-[-0.06em] text-[#214A1E]/[0.035] will-change-transform dark:text-[#E8EFE4]/[0.03]"
              >
                TRUST · CLARITY · TRUST
              </div>
              <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-24 sm:px-8 lg:py-32">
                <div className="mb-16">
                  <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#335C30] dark:text-[#90B96D]">
                    {bn ? "মূল সক্ষমতাসমূহ" : "Core Capabilities"}
                  </span>
                  <h2 className="mt-3 max-w-4xl text-[36px] font-black leading-[1.12] text-[#214A1E] sm:text-[54px] dark:text-[#E8EFE4]">
                    {bn ? "স্কুল ও কলেজের জন্য নির্মিত।" : "Built for Schools & Colleges."}
                    <br />
                    <span className="text-[#90B96D]">
                      {bn ? "১ম থেকে ১২শ শ্রেণি।" : "Classes 1 through 12."}
                    </span>
                  </h2>
                </div>

                <div className="divide-y divide-[#214A1E]/15 border-y border-[#214A1E]/15 dark:divide-[#E8EFE4]/15 dark:border-[#E8EFE4]/15">
                  {(bn
                    ? [
                        {
                          num: "০১",
                          title: "স্বতন্ত্র প্রতিষ্ঠান নিরাপত্তা",
                          desc: "প্রতিটি নিবন্ধিত স্কুল ও কলেজ সম্পূর্ণ আলাদা ওয়ার্কস্পেসে পরিচালিত হয় (১ম–১২শ শ্রেণি)—এক প্রতিষ্ঠানের তথ্য কখনো অন্য প্রতিষ্ঠানে প্রকাশ পায় না।",
                          meta: "ভেরিফাইড টেন্যান্ট আর্কিটেকচার",
                        },
                        {
                          num: "০২",
                          title: "অনলাইন ভর্তি ও ট্র্যাকিং",
                          desc: "আসন সংখ্যা, আবেদনের শেষ তারিখ ও প্রয়োজনীয় কাগজপত্রের তালিকা সহ ভর্তি কার্যক্রম প্রকাশ করুন। শিক্ষার্থীরা ট্র্যাকিং কোড দিয়ে সহজেই অবস্থা জানতে পারবে।",
                          meta: "পূর্ণাঙ্গ ভর্তি প্রক্রিয়া",
                          href: "/admissions/track",
                        },
                        {
                          num: "০৩",
                          title: "একাডেমিক রেকর্ড ও যাচাইকরণ",
                          desc: "দৈনিক উপস্থিতি, রুটিন, পরীক্ষা ও স্বয়ংক্রিয় GPA রিপোর্ট কার্ড পরিচালনা করুন—এবং /verify থেকে অফিসিয়াল সনদপত্র যাচাই করুন।",
                          meta: "পাবলিক ডকুমেন্ট ভেরিফিকেশন",
                          href: "/verify",
                        },
                        {
                          num: "০৪",
                          title: "আর্থিক স্বচ্ছতা ও অডিট",
                          desc: "মানসম্মত ফি রসিদ তৈরি, রিয়েল-টাইম বকেয়া পর্যবেক্ষণ এবং প্রতিটি লেনদেন ও সংশোধনের পূর্ণ অডিট ইতিহাস সংরক্ষণ করুন।",
                          meta: "রোল-ভিত্তিক অ্যাক্সেস ও অডিট ট্রেইল",
                        },
                      ]
                    : [
                        {
                          num: "01",
                          title: "Multi-Institution Isolation",
                          desc: "Each registered school or college operates within an independent, strictly isolated workspace covering Class 1 to Class 12 — preventing any cross-institution data access.",
                          meta: "Verified Tenant Architecture",
                        },
                        {
                          num: "02",
                          title: "Online Admissions & Tracking",
                          desc: "Publish admission cycles with seat limits, deadlines, and document checklists. Applicants submit records online and track review status directly via tracking code.",
                          meta: "End-to-End Admissions",
                          href: "/admissions/track",
                        },
                        {
                          num: "03",
                          title: "Academic Records & Verification",
                          desc: "Manage daily attendance, routines, examinations, and automated GPA report cards with public verification of issued certificates and official documents at /verify.",
                          meta: "Public Document Verification",
                          href: "/verify",
                        },
                        {
                          num: "04",
                          title: "Financial Accountability",
                          desc: "Issue standardized fee receipts, monitor term-wise dues in real time, and maintain complete audit logs for every collection, adjustment, and reversal.",
                          meta: "Role-Based Access & Audit Trail",
                        },
                      ]
                  ).map((item) => (
                    <div
                      key={item.num}
                      className="parallax-typo-row grid grid-cols-1 gap-5 py-10 will-change-transform md:grid-cols-12 md:items-baseline md:py-12"
                    >
                      <span className="font-mono text-[13px] font-bold tracking-[0.2em] text-[#90B96D] md:col-span-2">
                        {item.num}
                      </span>
                      <h3 className="text-[28px] font-black leading-[1.06] tracking-[-0.035em] text-[#214A1E] sm:text-[38px] md:col-span-5 dark:text-[#E8EFE4]">
                        {item.title}
                      </h3>
                      <div className="md:col-span-5">
                        <p className="text-[15px] leading-[1.7] text-muted-foreground">
                          {item.desc}
                        </p>
                        {item.href ? (
                          <Link
                            href={item.href}
                            className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#214A1E] hover:text-[#335C30] dark:text-[#90B96D]"
                          >
                            {item.meta}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <span className="mt-3 block font-mono text-[11.5px] font-bold uppercase tracking-[0.18em] text-[#335C30] dark:text-[#90B96D]">
                            {item.meta}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Minimal Hairline 3-Step Onboarding Strip */}
                <div className="parallax-steps-wrap relative mt-24">
                  <div className="mb-10 text-[#214A1E]/25 dark:text-[#E8EFE4]/20">
                    <ScrollDrawRail />
                  </div>
                  <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
                    {(bn
                      ? [
                          {
                            step: "০১",
                            title: "প্রতিষ্ঠান নিবন্ধন",
                            desc: "আপনার স্কুল বা কলেজের প্রোফাইল, EIIN, শিক্ষাবর্ষ ও ১ম–১২শ শ্রেণি কনফিগার করুন।",
                          },
                          {
                            step: "০২",
                            title: "রোল ও ক্রেডেনশিয়াল সেটআপ",
                            desc: "প্রিন্সিপাল, শিক্ষক, হিসাবরক্ষক, শিক্ষার্থী ও অভিভাবকদের জন্য নিরাপদ অ্যাকাউন্ট তৈরি করুন।",
                          },
                          {
                            step: "০৩",
                            title: "সমন্বিত পরিচালনা শুরু",
                            desc: "ভর্তি, উপস্থিতি, পরীক্ষা, নোটিশ ও ফি হিসাবরক্ষণ পরিচালনা করুন একক পোর্টাল থেকে।",
                          },
                        ]
                      : [
                          {
                            step: "01",
                            title: "Institution Registration",
                            desc: "Configure your school or college profile, EIIN, academic sessions, and classes from Grade 1 to 12.",
                          },
                          {
                            step: "02",
                            title: "Role & Credential Setup",
                            desc: "Provision secure accounts for Principals, Teachers, Accountants, Students, and Guardians.",
                          },
                          {
                            step: "03",
                            title: "Centralized Operations",
                            desc: "Conduct admissions, attendance, examinations, notices, and fee accounting through one formal portal.",
                          },
                        ]
                    ).map((s) => (
                      <div key={s.step} className="parallax-step-card will-change-transform">
                        <span className="block font-sans text-[44px] font-black leading-none tracking-[-0.05em] text-[#90B96D]/60">
                          {s.step}
                        </span>
                        <h3 className="mt-4 text-[24px] font-black tracking-[-0.025em] text-[#214A1E] dark:text-[#E8EFE4]">
                          {s.title}
                        </h3>
                        <p className="mt-2.5 text-[14.5px] leading-[1.68] text-muted-foreground">
                          {s.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 5. FULL-BLEED DEEP FOREST TYPOGRAPHIC CTA (No card container) */}
            <section className="parallax-cta-section overflow-hidden bg-[#214A1E] text-[#E8EFE4]">
              <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start justify-between gap-10 px-5 py-24 sm:px-8 lg:flex-row lg:items-end lg:py-32">
                <div className="parallax-cta-text max-w-3xl will-change-transform">
                  <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#90B96D]">
                    {bn ? "প্রাতিষ্ঠানিক অ্যাক্সেস" : "Institutional Access"}
                  </span>
                  <h2 className="mt-4 text-[40px] font-black leading-[1.12] text-white sm:text-[60px] lg:text-[70px]">
                    {bn ? "প্রতিটি স্কুল ও কলেজের জন্য" : "Digital governance for"}
                    <br />
                    <span className="text-[#90B96D]">
                      {bn ? "আধুনিক ডিজিটাল ব্যবস্থাপনা।" : "every school & college."}
                    </span>
                  </h2>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-5">
                  <MagneticWrap strength={0.22}>
                    <motion.div
                      whileHover={{ scale: 1.045, y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 460, damping: 24 }}
                    >
                      <Link
                        href="/login"
                        className="inline-flex h-14 items-center justify-center rounded-full bg-[#E8EFE4] px-10 text-[15px] font-black tracking-[-0.01em] text-[#214A1E] transition-colors hover:bg-white"
                      >
                        {t("signInNow")}
                      </Link>
                    </motion.div>
                  </MagneticWrap>
                </div>
              </div>
            </section>
          </main>

          <CurtainFooter siteName={siteName} includeRevealStage={false} />
        </div>
      </SmoothScroll>
    </>
  );
}
