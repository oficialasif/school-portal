"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarCheck2,
  ChevronRight,
  FileCheck2,
  KeyRound,
  Lock,
  ReceiptText,
  Users,
} from "lucide-react";
import { Link000, Link001 } from "@/components/ui/skiper-ui/skiper40";
import { SmoothScroll } from "@/components/shared/smooth-scroll";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { ThemeToggle } from "@/components/shared/theme-provider";
import { OdometerNumber } from "@/components/shared/odometer-number";
import { TextDecode } from "@/components/shared/text-decode";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

type FeatureCategory = "All" | "Academics" | "Exams" | "Finance" | "Security";

const CATEGORIES: { id: FeatureCategory; key: string }[] = [
  { id: "All", key: "catAll" },
  { id: "Academics", key: "catAcademics" },
  { id: "Exams", key: "catExams" },
  { id: "Finance", key: "catFinance" },
  { id: "Security", key: "catSecurity" },
];

const FEATURES = [
  {
    category: "Academics" as const,
    icon: CalendarCheck2,
    tone: "emerald" as const,
    titleKey: "feat1Title",
    descKey: "feat1Desc",
    tagKey: "feat1Tag",
  },
  {
    category: "Exams" as const,
    icon: FileCheck2,
    tone: "coral" as const,
    titleKey: "feat2Title",
    descKey: "feat2Desc",
    tagKey: "feat2Tag",
  },
  {
    category: "Finance" as const,
    icon: ReceiptText,
    tone: "emerald" as const,
    titleKey: "feat3Title",
    descKey: "feat3Desc",
    tagKey: "feat3Tag",
  },
  {
    category: "Academics" as const,
    icon: Users,
    tone: "coral" as const,
    titleKey: "feat4Title",
    descKey: "feat4Desc",
    tagKey: "feat4Tag",
  },
  {
    category: "Security" as const,
    icon: KeyRound,
    tone: "emerald" as const,
    titleKey: "feat5Title",
    descKey: "feat5Desc",
    tagKey: "feat5Tag",
  },
  {
    category: "Academics" as const,
    icon: BookOpen,
    tone: "coral" as const,
    titleKey: "feat6Title",
    descKey: "feat6Desc",
    tagKey: "feat6Tag",
  },
];

const ONBOARDING_STEPS = [
  {
    step: "01",
    accent: "bg-[#FF6B35] text-white",
    titleKey: "step1Title",
    descKey: "step1Desc",
  },
  {
    step: "02",
    accent: "bg-[#16B88D] text-white",
    titleKey: "step2Title",
    descKey: "step2Desc",
  },
  {
    step: "03",
    accent: "bg-[#121518] text-white dark:bg-primary",
    titleKey: "step3Title",
    descKey: "step3Desc",
  },
];

const SECURITY_PILLARS = [
  { labelKey: "sec1Label", descKey: "sec1Desc" },
  { labelKey: "sec2Label", descKey: "sec2Desc" },
  { labelKey: "sec3Label", descKey: "sec3Desc" },
  { labelKey: "sec4Label", descKey: "sec4Desc" },
];

type NavSectionId = "home" | "about" | "features" | "security" | "how-it-works";

const NAV_ITEMS: { id: NavSectionId; href: string; labelKey: string }[] = [
  { id: "home", href: "#home", labelKey: "home" },
  { id: "about", href: "#about", labelKey: "about" },
  { id: "features", href: "#features", labelKey: "features" },
  { id: "security", href: "#security", labelKey: "security" },
  { id: "how-it-works", href: "#how-it-works", labelKey: "howItWorks" },
];

export function LandingContent({ siteName }: { siteName: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<FeatureCategory>("All");
  const [activeNav, setActiveNav] = useState<NavSectionId>("home");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const sectionIds: NavSectionId[] = ["about", "features", "security", "how-it-works"];
    const handleScroll = () => {
      const scrollY = window.scrollY;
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

  const filteredFeatures =
    selectedCategory === "All"
      ? FEATURES
      : FEATURES.filter((f) => f.category === selectedCategory);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".gsap-stat", {
        y: 18,
        opacity: 0,
        duration: 0.5,
        ease: "power3.out",
        stagger: 0.1,
        scrollTrigger: {
          trigger: ".gsap-stats-row",
          start: "top 86%",
          once: true,
        },
      });

      gsap.from(".gsap-step", {
        y: 20,
        opacity: 0,
        duration: 0.52,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: {
          trigger: ".gsap-steps-grid",
          start: "top 84%",
          once: true,
        },
      });

      gsap.to(".gsap-shape-emerald", {
        y: -18,
        rotation: -6,
        ease: "none",
        scrollTrigger: {
          trigger: ".gsap-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });

      gsap.to(".gsap-shape-coral", {
        y: 14,
        rotation: 8,
        ease: "none",
        scrollTrigger: {
          trigger: ".gsap-hero",
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <SmoothScroll>
      <div
        ref={containerRef}
        className="flex min-h-screen flex-col bg-background text-foreground transition-colors"
      >
        {/* Reading progress bar */}
        <motion.div
          style={{ scaleX }}
          aria-hidden="true"
          className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#FF6B35]"
        />

        {/* Top Navigation */}
        <header className="sticky top-0 z-40 border-b border-border bg-[#FFF3EC]/85 backdrop-blur-md dark:bg-[#101413]/85">
          <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between px-5 sm:px-8">
            <Link href="/" className="inline-flex items-center">
              <BrandWordmark siteName={siteName} />
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
              {NAV_ITEMS.map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <Link000
                    key={item.id}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-1.5 text-[14px] transition-colors",
                      isActive
                        ? "font-semibold text-[#FF6B35]"
                        : "font-medium text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="home-nav-active-dot"
                        transition={{ type: "spring", stiffness: 420, damping: 30 }}
                        className="h-1.5 w-1.5 rounded-full bg-[#FF6B35]"
                      />
                    )}
                    {t(item.labelKey)}
                  </Link000>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <LanguageSwitcher />
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#121518] px-6 text-[13px] font-semibold text-white transition-transform hover:bg-[#1f2429] active:scale-[0.98] dark:bg-primary dark:text-primary-foreground"
              >
                {t("signIn")}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* HERO SECTION */}
          <section id="home" className="gsap-hero relative overflow-hidden bg-gradient-to-b from-[#FFF3EC] via-[#FFF6F1] to-background dark:from-[#161c1b] dark:via-[#121716] dark:to-background">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[46%] top-20 hidden h-2.5 w-2.5 rounded-full bg-[#FF6B35] lg:block"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-[24%] top-12 hidden h-3.5 w-3.5 rounded-full bg-[#16B88D] lg:block"
            />

            <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-1 items-end gap-10 px-5 pt-12 sm:px-8 lg:grid-cols-12 lg:pt-16">
              {/* Left Copy (clean — Sign In Now & How it Works buttons removed as requested) */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="pb-12 lg:col-span-6 lg:pb-24"
              >
                <span className="inline-block -rotate-3 rounded-full bg-[#FF6B35] px-4 py-1.5 text-[12px] font-semibold tracking-wide text-white shadow-sm">
                  {t("heroBadge")}
                </span>

                <h1 className="mt-5 text-[42px] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[56px] lg:text-[62px]">
                  {t("heroLine1")}
                  <br />
                  {t("heroLine2")}
                  <br />
                  <span className="text-[#FF6B35]">
                    <TextDecode text={t("heroLine3")} />
                  </span>
                </h1>

                <p className="mt-6 max-w-lg text-[15px] leading-[1.7] text-muted-foreground">
                  {t("heroSubtitle")}
                </p>
              </motion.div>

              {/* Right Visual — Transparent cutout directly over hero backdrop & geometric shapes */}
              <div className="relative flex items-end justify-center lg:col-span-6 lg:justify-end">
                <div
                  aria-hidden="true"
                  className="gsap-shape-emerald pointer-events-none absolute right-2 top-[16%] h-[230px] w-[260px] -rotate-6 rounded-[32px] bg-[#16B88D] shadow-[0_24px_48px_-18px_rgba(22,184,141,0.42)] sm:h-[260px] sm:w-[300px]"
                />
                <div
                  aria-hidden="true"
                  className="gsap-shape-coral pointer-events-none absolute bottom-10 left-4 h-[170px] w-[230px] rotate-6 rounded-[28px] bg-[#FF6B35] shadow-[0_24px_48px_-18px_rgba(255,107,53,0.42)] sm:left-8"
                />

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
                  className="relative z-10 w-full max-w-[560px]"
                >
                  <Image
                    src="/images/hero-students.png"
                    alt="Three cheerful high school students holding books and discussing together"
                    width={914}
                    height={717}
                    priority
                    className="h-auto w-full object-contain drop-shadow-[0_18px_36px_rgba(18,21,24,0.08)]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background via-background/70 to-transparent"
                  />
                </motion.div>
              </div>
            </div>
          </section>

          {/* ABOUT US & BOLD STAT STRIP */}
          <section id="about" className="border-b border-border bg-background">
            <div className="mx-auto w-full max-w-[1040px] px-5 py-20 text-center sm:px-8 lg:py-24">
              <span className="inline-block -rotate-2 rounded-full bg-[#16B88D] px-4 py-1.5 text-[12px] font-semibold text-white shadow-sm">
                {t("aboutBadge")}
              </span>

              <h2 className="mx-auto mt-6 max-w-3xl text-[24px] font-semibold leading-[1.45] tracking-[-0.02em] text-foreground sm:text-[32px]">
                {t("aboutStatement1")}{" "}
                <span className="font-medium text-muted-foreground">{t("aboutStatement2")}</span>{" "}
                {t("aboutStatement3")}{" "}
                <span className="font-medium text-muted-foreground">{t("aboutStatement4")}</span>{" "}
                {t("aboutStatement5")}
              </h2>

              <div className="gsap-stats-row mt-14 grid grid-cols-1 gap-8 border-t border-border pt-10 sm:grid-cols-3">
                <div className="gsap-stat flex items-center justify-center gap-3 text-left">
                  <span className="text-[40px] font-extrabold tracking-[-0.03em] text-foreground">
                    <OdometerNumber value="6+" />
                  </span>
                  <span className="max-w-[150px] text-[12px] leading-snug text-muted-foreground">
                    {t("stat1Label")}
                  </span>
                </div>
                <div className="gsap-stat flex items-center justify-center gap-3 text-left">
                  <span className="text-[40px] font-extrabold tracking-[-0.03em] text-foreground">
                    <OdometerNumber value="5.0" />
                  </span>
                  <span className="max-w-[150px] text-[12px] leading-snug text-muted-foreground">
                    {t("stat2Label")}
                  </span>
                </div>
                <div className="gsap-stat flex items-center justify-center gap-3 text-left">
                  <span className="text-[40px] font-extrabold tracking-[-0.03em] text-foreground">
                    <OdometerNumber value="100%" />
                  </span>
                  <span className="max-w-[155px] text-[12px] leading-snug text-muted-foreground">
                    {t("stat3Label")}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* EXPLORE OUR PLATFORM */}
          <section id="features" className="bg-muted/40">
            <div className="mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8 lg:py-24">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div>
                  <span className="inline-block -rotate-2 rounded-full bg-[#FF6B35] px-4 py-1 text-[12px] font-semibold text-white">
                    {t("exploreBadge")}
                  </span>
                  <h2 className="mt-4 text-[32px] font-extrabold tracking-[-0.03em] text-foreground sm:text-[40px]">
                    {t("exploreTitle")}
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter platform features"
                  className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-card p-1.5 shadow-[0_8px_24px_-12px_rgba(18,21,24,0.08)]"
                >
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                          "relative rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors",
                          active
                            ? "text-white"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="feature-filter-pill"
                            transition={{ type: "spring", stiffness: 400, damping: 34 }}
                            className="absolute inset-0 rounded-full bg-[#FF6B35]"
                          />
                        )}
                        <span className="relative z-10">{t(cat.key)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <motion.div layout className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filteredFeatures.map((feature) => {
                    const Icon = feature.icon;
                    const isEmerald = feature.tone === "emerald";
                    return (
                      <motion.article
                        layout
                        key={feature.titleKey}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.24, ease: EASE }}
                        className="group flex flex-col justify-between rounded-3xl border border-border bg-card p-7 shadow-[0_10px_30px_-20px_rgba(18,21,24,0.12)] transition-all hover:-translate-y-1 hover:border-primary/40"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span
                              className={cn(
                                "flex h-12 w-12 items-center justify-center rounded-2xl",
                                isEmerald
                                  ? "bg-[#E6F8F3] text-[#16B88D] dark:bg-[#16B88D]/15"
                                  : "bg-[#FFF0E9] text-[#FF6B35] dark:bg-[#FF6B35]/15"
                              )}
                            >
                              <Icon className="h-6 w-6" strokeWidth={1.75} />
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-3 py-1 text-[11px] font-semibold",
                                isEmerald
                                  ? "bg-[#E6F8F3] text-[#0F8D6C] dark:bg-[#16B88D]/15 dark:text-[#30E3CA]"
                                  : "bg-[#FFF0E9] text-[#D95322] dark:bg-[#FF6B35]/15 dark:text-[#FF8A5C]"
                              )}
                            >
                              {t(feature.tagKey)}
                            </span>
                          </div>

                          <h3 className="mt-6 text-[19px] font-bold tracking-tight text-foreground">
                            {t(feature.titleKey)}
                          </h3>
                          <p className="mt-2.5 text-[14px] leading-[1.65] text-muted-foreground">
                            {t(feature.descKey)}
                          </p>
                        </div>

                        <div className="mt-6 flex items-center gap-1.5 text-[13px] font-semibold text-foreground group-hover:text-[#FF6B35]">
                          <span>{t("includedLabel")}</span>
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            </div>
          </section>

          {/* SECURITY & PRIVACY ARCHITECTURE */}
          <section id="security" className="border-y border-border bg-[#FFF3EC]/55 dark:bg-[#161c1b]">
            <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:py-24">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 -rotate-1 rounded-full bg-[#16B88D] px-4 py-1 text-[12px] font-semibold text-white">
                  <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                  {t("security")}
                </span>
                <h2 className="mt-5 text-[30px] font-extrabold leading-[1.15] tracking-[-0.025em] text-foreground sm:text-[36px]">
                  {t("securityTitle")}
                </h2>
                <p className="mt-4 text-[15px] leading-[1.7] text-muted-foreground">
                  {t("securitySubtitle")}
                </p>
                <div className="mt-6">
                  <Link000
                    href="/privacy"
                    className="inline-flex text-[14px] font-semibold text-[#FF6B35]"
                  >
                    {t("privacyPolicy")}
                  </Link000>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                {SECURITY_PILLARS.map((item, idx) => (
                  <div
                    key={item.labelKey}
                    className="rounded-2xl border border-border bg-card p-6 shadow-[0_8px_24px_-18px_rgba(18,21,24,0.12)]"
                  >
                    <span
                      className={cn(
                        "inline-block h-2 w-8 rounded-full",
                        idx % 2 === 0 ? "bg-[#16B88D]" : "bg-[#FF6B35]"
                      )}
                    />
                    <h3 className="mt-4 text-[15px] font-bold text-foreground">
                      {t(item.labelKey)}
                    </h3>
                    <p className="mt-2 text-[13px] leading-[1.6] text-muted-foreground">
                      {t(item.descKey)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* HOW IT WORKS */}
          <section
            id="how-it-works"
            className="mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8 lg:py-24"
          >
            <div className="text-center">
              <span className="inline-block rotate-1 rounded-full bg-[#FF6B35] px-4 py-1 text-[12px] font-semibold text-white">
                {t("howBadge")}
              </span>
              <h2 className="mt-4 text-[30px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[38px]">
                {t("howTitle")}
              </h2>
            </div>

            <div className="gsap-steps-grid mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {ONBOARDING_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="gsap-step rounded-3xl border border-border bg-card p-7"
                >
                  <span
                    className={cn(
                      "inline-flex h-11 w-11 items-center justify-center rounded-2xl font-mono text-[14px] font-bold",
                      item.accent
                    )}
                  >
                    {item.step}
                  </span>
                  <h3 className="mt-5 text-[18px] font-bold text-foreground">
                    {t(item.titleKey)}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.65] text-muted-foreground">
                    {t(item.descKey)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* DARK CHARCOAL CTA BANNER */}
          <section className="mx-auto w-full max-w-[1280px] px-5 pb-20 sm:px-8 lg:pb-24">
            <div className="relative overflow-hidden rounded-[32px] bg-[#121518] px-7 py-12 text-white sm:px-12 md:flex md:items-center md:justify-between md:gap-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-16 h-60 w-60 rounded-full bg-[#16B88D]/25 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 left-10 h-52 w-52 rounded-full bg-[#FF6B35]/20 blur-3xl"
              />

              <div className="relative z-10 max-w-xl">
                <h2 className="text-[26px] font-extrabold tracking-[-0.02em] sm:text-[32px]">
                  {t("ctaTitle")}
                </h2>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/75">
                  {t("ctaSubtitle")}
                </p>
              </div>

              <div className="relative z-10 mt-6 flex shrink-0 flex-wrap gap-3 md:mt-0">
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#16B88D] px-7 text-[14px] font-semibold text-white transition-colors hover:bg-[#12a17b]"
                >
                  <span>{t("signInNow")}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* PROFESSIONAL FOOTER */}
        <footer className="border-t border-border bg-[#FFF8F4] dark:bg-[#0c100f]">
          <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <Link href="/" className="inline-flex items-center">
                <BrandWordmark siteName={siteName} />
              </Link>
              <p className="mt-3 max-w-sm text-[13px] leading-[1.65] text-muted-foreground">
                {t("footerDesc")}
              </p>
            </div>

            <div>
              <div className="text-[13px] font-bold text-foreground">{t("footerPlatform")}</div>
              <ul className="mt-3 space-y-2.5 text-[13px] text-muted-foreground">
                <li>
                  <Link000 href="#about" className="w-fit hover:text-foreground">
                    {t("about")}
                  </Link000>
                </li>
                <li>
                  <Link000 href="#features" className="w-fit hover:text-foreground">
                    {t("features")}
                  </Link000>
                </li>
                <li>
                  <Link000 href="#security" className="w-fit hover:text-foreground">
                    {t("security")}
                  </Link000>
                </li>
                <li>
                  <Link000 href="#how-it-works" className="w-fit hover:text-foreground">
                    {t("howItWorks")}
                  </Link000>
                </li>
              </ul>
            </div>

            <div>
              <div className="text-[13px] font-bold text-foreground">{t("footerLegal")}</div>
              <ul className="mt-3 space-y-2.5 text-[13px] text-muted-foreground">
                <li>
                  <Link000 href="/login" className="w-fit hover:text-foreground">
                    {t("signIn")}
                  </Link000>
                </li>
                <li>
                  <Link000 href="/privacy" className="w-fit hover:text-foreground">
                    {t("privacyPolicy")}
                  </Link000>
                </li>
                <li>
                  <Link000 href="/terms" className="w-fit hover:text-foreground">
                    {t("termsOfService")}
                  </Link000>
                </li>
                <li className="font-mono text-[12px] text-muted-foreground">
                  Asia/Dhaka · BDT
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border">
            <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-3 px-5 py-4 text-[12px] text-muted-foreground sm:px-8">
              <span>
                © {new Date().getFullYear()} {siteName}. {t("rightsReserved")}
              </span>

              <div className="flex items-center gap-2">
                <span>{t("developedBy")}</span>
                <Link001
                  href="https://oficialasif.vercel.app"
                  className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-[#FF6B35]"
                >
                  <BriefcaseBusiness
                    className="h-3.5 w-3.5 text-[#FF6B35]"
                    strokeWidth={2}
                  />
                  <span>Asif Mahmud</span>
                </Link001>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
