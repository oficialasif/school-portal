"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck2,
  ChevronRight,
  FileCheck2,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  ReceiptText,
  ShieldCheck,
  Target,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Link000 } from "@/components/ui/skiper-ui/skiper40";
import { CurtainFooter, CurtainRevealStage } from "@/components/marketing/curtain-footer";
import { SmoothScroll } from "@/components/shared/smooth-scroll";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { ThemeToggle } from "@/components/shared/theme-provider";
import { NavbarSchoolSearch } from "@/components/shared/navbar-school-search";
import { OdometerNumber } from "@/components/shared/odometer-number";
import { TextDecode } from "@/components/shared/text-decode";
import {
  MagneticWrap,
  ScrollDrawRail,
  ScrollScrubText,
} from "@/components/shared/gsap-effects";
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

const PURPOSE_CARDS = [
  {
    icon: Target,
    tone: "coral" as const,
    titleKey: "purpose1Title",
    descKey: "purpose1Desc",
  },
  {
    icon: Building2,
    tone: "emerald" as const,
    titleKey: "purpose2Title",
    descKey: "purpose2Desc",
  },
  {
    icon: Layers,
    tone: "coral" as const,
    titleKey: "purpose3Title",
    descKey: "purpose3Desc",
  },
];

const ROADMAP_STAGES = [
  {
    code: "01",
    active: false,
    titleKey: "stagePrimaryTitle",
    descKey: "stagePrimaryDesc",
    statusKey: "statusUpcoming",
  },
  {
    code: "02",
    active: true,
    titleKey: "stageSecondaryTitle",
    descKey: "stageSecondaryDesc",
    statusKey: "statusActive",
  },
  {
    code: "03",
    active: false,
    titleKey: "stageCollegeTitle",
    descKey: "stageCollegeDesc",
    statusKey: "statusUpcoming",
  },
];

const ROLE_BENEFITS = [
  {
    icon: ShieldCheck,
    tone: "emerald" as const,
    titleKey: "ben1Title",
    descKey: "ben1Desc",
  },
  {
    icon: GraduationCap,
    tone: "coral" as const,
    titleKey: "ben2Title",
    descKey: "ben2Desc",
  },
  {
    icon: Wallet,
    tone: "emerald" as const,
    titleKey: "ben3Title",
    descKey: "ben3Desc",
  },
  {
    icon: UserCheck,
    tone: "coral" as const,
    titleKey: "ben4Title",
    descKey: "ben4Desc",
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
      {/* Fixed elements MUST live outside ScrollSmoother's #smooth-content */}
      <motion.div
        style={{ scaleX }}
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-50 h-[3px] origin-left bg-[#FF6B35]"
      />
      <header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-[#FFF3EC]/95 backdrop-blur-md dark:bg-[#101413]/95">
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
                  onClick={(e) => handleNavClick(e, item.id)}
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
            <NavbarSchoolSearch />
            <ThemeToggle />
            <LanguageSwitcher />
            <MagneticWrap strength={0.18}>
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#121518] px-6 text-[13px] font-semibold text-white transition-colors hover:bg-[#1f2429] dark:bg-primary dark:text-primary-foreground"
              >
                {t("signIn")}
              </Link>
            </MagneticWrap>
          </div>
        </div>
      </header>
      <CurtainRevealStage siteName={siteName} />

      <SmoothScroll>
        <div
          ref={containerRef}
          className="relative z-10 flex min-h-screen flex-col transition-colors"
        >
        <main className="relative z-10 flex-1 bg-background pt-[72px]">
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
                  data-speed="0.92"
                  className="gsap-shape-emerald pointer-events-none absolute right-2 top-[16%] h-[230px] w-[260px] -rotate-6 rounded-[32px] bg-[#16B88D] shadow-[0_24px_48px_-18px_rgba(22,184,141,0.42)] sm:h-[260px] sm:w-[300px]"
                />
                <div
                  aria-hidden="true"
                  data-speed="1.08"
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
                <ScrollScrubText
                  text={`${t("aboutStatement1")} ${t("aboutStatement2")} ${t("aboutStatement3")} ${t("aboutStatement4")} ${t("aboutStatement5")}`}
                />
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

              {/* Purpose, Multi-School Isolation & Growth */}
              <div className="mt-14 grid grid-cols-1 gap-5 text-left md:grid-cols-3">
                {PURPOSE_CARDS.map((card, idx) => {
                  const Icon = card.icon;
                  const isEmerald = card.tone === "emerald";
                  return (
                    <motion.article
                      key={card.titleKey}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: "some" }}
                      transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE }}
                      className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_10px_30px_-20px_rgba(18,21,24,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-[0_18px_40px_-22px_rgba(18,21,24,0.18)]"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100",
                          isEmerald ? "bg-[#16B88D]" : "bg-[#FF6B35]"
                        )}
                      />
                      <span
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110",
                          isEmerald
                            ? "bg-[#E6F8F3] text-[#16B88D] dark:bg-[#16B88D]/15"
                            : "bg-[#FFF0E9] text-[#FF6B35] dark:bg-[#FF6B35]/15"
                        )}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.85} />
                      </span>
                      <h3 className="mt-5 text-[17px] font-bold tracking-tight text-foreground">
                        {t(card.titleKey)}
                      </h3>
                      <p className="mt-2.5 text-[13.5px] leading-[1.68] text-muted-foreground">
                        {t(card.descKey)}
                      </p>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* PLATFORM ROADMAP & ROLE BENEFITS */}
          <section id="benefits" className="border-b border-border bg-[#FFF3EC]/45 dark:bg-[#131817]">
            <div className="mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8 lg:py-24">
              {/* Platform Roadmap */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.45, ease: EASE }}
                className="text-center"
              >
                <span className="inline-block -rotate-1 rounded-full bg-[#16B88D] px-4 py-1 text-[12px] font-semibold text-white shadow-sm">
                  {t("roadmapBadge")}
                </span>
                <h2 className="mt-4 text-[30px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[38px]">
                  {t("roadmapTitle")}
                </h2>
                <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-[1.7] text-muted-foreground">
                  {t("roadmapSubtitle")}
                </p>
              </motion.div>

              <div className="relative mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
                <div className="pointer-events-none absolute left-[16%] right-[16%] top-9 hidden text-border md:block">
                  <ScrollDrawRail />
                </div>
                {ROADMAP_STAGES.map((stage, idx) => (
                  <motion.div
                    key={stage.code}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.45, delay: idx * 0.1, ease: EASE }}
                    className={cn(
                      "group relative rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1",
                      stage.active
                        ? "border-[#16B88D]/55 bg-card shadow-[0_16px_38px_-22px_rgba(22,184,141,0.42)]"
                        : "border-border bg-card/80 hover:border-border hover:bg-card hover:shadow-[0_14px_30px_-22px_rgba(18,21,24,0.16)]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          "inline-flex h-10 w-10 items-center justify-center rounded-2xl font-mono text-[13px] font-bold transition-transform duration-300 group-hover:scale-105",
                          stage.active
                            ? "bg-[#16B88D] text-white shadow-sm"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {stage.code}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold",
                          stage.active
                            ? "bg-[#E6F8F3] text-[#0F8D6C] dark:bg-[#16B88D]/20 dark:text-[#30E3CA]"
                            : "bg-[#FFF0E9] text-[#D95322] dark:bg-[#FF6B35]/15 dark:text-[#FF8A5C]"
                        )}
                      >
                        {stage.active && (
                          <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16B88D] opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#16B88D]" />
                          </span>
                        )}
                        {t(stage.statusKey)}
                      </span>
                    </div>
                    <h3 className="mt-5 text-[18px] font-bold tracking-tight text-foreground">
                      {t(stage.titleKey)}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-[1.68] text-muted-foreground">
                      {t(stage.descKey)}
                    </p>
                  </motion.div>
                ))}
              </div>

              {/* Key Advantages / Role Benefits */}
              <div className="mt-20">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="max-w-2xl"
                >
                  <span className="inline-block rotate-1 rounded-full bg-[#FF6B35] px-4 py-1 text-[12px] font-semibold text-white shadow-sm">
                    {t("benefitsBadge")}
                  </span>
                  <h2 className="mt-4 text-[30px] font-extrabold tracking-[-0.025em] text-foreground sm:text-[38px]">
                    {t("benefitsTitle")}
                  </h2>
                  <p className="mt-3 text-[15px] leading-[1.7] text-muted-foreground">
                    {t("benefitsSubtitle")}
                  </p>
                </motion.div>

                <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {ROLE_BENEFITS.map((item, idx) => {
                    const Icon = item.icon;
                    const isEmerald = item.tone === "emerald";
                    return (
                      <motion.article
                        key={item.titleKey}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.42, delay: idx * 0.07, ease: EASE }}
                        className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-[0_8px_24px_-18px_rgba(18,21,24,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-[0_18px_36px_-22px_rgba(18,21,24,0.18)]"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100",
                            isEmerald ? "bg-[#16B88D]" : "bg-[#FF6B35]"
                          )}
                        />
                        <span
                          className={cn(
                            "flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110",
                            isEmerald
                              ? "bg-[#E6F8F3] text-[#16B88D] dark:bg-[#16B88D]/15"
                              : "bg-[#FFF0E9] text-[#FF6B35] dark:bg-[#FF6B35]/15"
                          )}
                        >
                          <Icon className="h-5 w-5" strokeWidth={1.85} />
                        </span>
                        <h3 className="mt-5 text-[16px] font-bold tracking-tight text-foreground">
                          {t(item.titleKey)}
                        </h3>
                        <p className="mt-2 text-[13.5px] leading-[1.68] text-muted-foreground">
                          {t(item.descKey)}
                        </p>
                      </motion.article>
                    );
                  })}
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
                  <motion.div
                    key={item.labelKey}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: "some" }}
                    transition={{ duration: 0.42, delay: idx * 0.08, ease: EASE }}
                    className="group rounded-2xl border border-border bg-card p-6 shadow-[0_8px_24px_-18px_rgba(18,21,24,0.12)] transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_16px_34px_-20px_rgba(18,21,24,0.18)]"
                  >
                    <span
                      className={cn(
                        "inline-block h-1.5 w-8 rounded-full transition-all duration-300 group-hover:w-12",
                        idx % 2 === 0 ? "bg-[#16B88D]" : "bg-[#FF6B35]"
                      )}
                    />
                    <h3 className="mt-4 text-[15px] font-bold text-foreground">
                      {t(item.labelKey)}
                    </h3>
                    <p className="mt-2 text-[13px] leading-[1.65] text-muted-foreground">
                      {t(item.descKey)}
                    </p>
                  </motion.div>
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

            <div className="gsap-steps-grid relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden text-border md:block">
                <ScrollDrawRail />
              </div>
              {ONBOARDING_STEPS.map((item, idx) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, delay: idx * 0.1, ease: EASE }}
                  className="gsap-step group relative rounded-3xl border border-border bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-[0_18px_36px_-22px_rgba(18,21,24,0.18)]"
                >
                  <span
                    className={cn(
                      "inline-flex h-11 w-11 items-center justify-center rounded-2xl font-mono text-[14px] font-bold shadow-sm transition-transform duration-300 group-hover:scale-110",
                      item.accent
                    )}
                  >
                    {item.step}
                  </span>
                  <h3 className="mt-5 text-[18px] font-bold text-foreground">
                    {t(item.titleKey)}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.68] text-muted-foreground">
                    {t(item.descKey)}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>

          {/* DARK CHARCOAL CTA BANNER */}
          <section className="mx-auto w-full max-w-[1280px] px-5 pb-20 sm:px-8 lg:pb-24">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.5, ease: EASE }}
              className="relative overflow-hidden rounded-[32px] bg-[#121518] px-7 py-12 text-white shadow-[0_24px_60px_-28px_rgba(18,21,24,0.45)] sm:px-12 md:flex md:items-center md:justify-between md:gap-8"
            >
              <motion.div
                aria-hidden="true"
                animate={{ scale: [1, 1.08, 1], opacity: [0.25, 0.35, 0.25] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute -right-12 -top-16 h-60 w-60 rounded-full bg-[#16B88D]/30 blur-3xl"
              />
              <motion.div
                aria-hidden="true"
                animate={{ scale: [1, 1.1, 1], opacity: [0.2, 0.3, 0.2] }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="pointer-events-none absolute -bottom-16 left-10 h-52 w-52 rounded-full bg-[#FF6B35]/25 blur-3xl"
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
                <MagneticWrap strength={0.28}>
                  <Link
                    href="/login"
                    className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#16B88D] px-7 text-[14px] font-semibold text-white transition-colors hover:bg-[#12a17b]"
                  >
                    <span>{t("signInNow")}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={2} />
                  </Link>
                </MagneticWrap>
              </div>
            </motion.div>
          </section>
        </main>

        {/* UNIQUE CURTAIN-REVEAL FOOTER WITH GIANT GSAP WORDMARK */}
        <CurtainFooter siteName={siteName} includeRevealStage={false} />
      </div>
    </SmoothScroll>
    </>
  );
}
