"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Compass, Home, Layers, Users } from "lucide-react";
import { Link000 } from "@/components/ui/skiper-ui/skiper40";
import {
  CurtainFooter,
  CurtainRevealStage,
} from "@/components/marketing/curtain-footer";
import { SplitRoleAccordion } from "@/components/marketing/split-role-accordion";
import {
  DesktopMandateGraphic,
  MobilePlatformDiagram,
  MobileRolesDiagram,
  MobileVisionDiagram,
} from "@/components/marketing/mobile-section-diagrams";
import { LogoCutoutReveal } from "@/components/shared/logo-cutout-reveal";
import { SmoothScroll } from "@/components/shared/smooth-scroll";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { NavbarSchoolSearch } from "@/components/shared/navbar-school-search";
import {
  MagneticWrap,
  ScrollDrawRail,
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

const TO_BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toLocaleDigits(val: string, bn: boolean) {
  if (!bn) return val;
  return val.replace(/\d/g, (d) => TO_BN_DIGITS[Number(d)] ?? d);
}

function AnimatedStatValue({
  target,
  prefix = "",
  suffix = "",
  bn,
}: {
  target: number;
  prefix?: string;
  suffix?: string;
  bn: boolean;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(target);
      return;
    }
    const duration = 1200;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCount(Math.round(eased * target));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return (
    <span>
      {toLocaleDigits(`${prefix}${count}${suffix}`, bn)}
    </span>
  );
}

const HERO_SLIDES = [
  {
    src: "/images/hero-classroom-bg.jpg",
    pos: "object-[72%_center] md:object-[82%_center] lg:object-[92%_center]",
  },
  {
    src: "/images/hero-slide-2.jpg",
    pos: "object-[60%_center] md:object-[68%_center] lg:object-[75%_center]",
  },
  {
    src: "/images/hero-slide-3.jpg",
    pos: "object-[58%_35%] md:object-[68%_35%] lg:object-[72%_35%]",
  },
  {
    src: "/images/hero-slide-4.jpg",
    pos: "object-[55%_center] md:object-[65%_center] lg:object-[72%_center]",
  },
] as const;

export function LandingContent({ siteName }: { siteName: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { locale, t } = useLanguage();
  const bn = locale === "bn";
  const [activeNav, setActiveNav] = useState<NavSectionId>("home");
  const [heroSlide, setHeroSlide] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, []);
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
      // 0. Hero Staggered Entrance & Micro-Animations (GSAP Timeline)
      const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
      heroTl
        .from(".hero-title-line", {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.1,
          clearProps: "transform",
        })
        .fromTo(
          ".hero-highlight-bar",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.6, ease: "power2.out" },
          "-=0.3"
        )
        .from(
          ".hero-subtitle-reveal",
          { y: 16, opacity: 0, duration: 0.5, clearProps: "transform" },
          "-=0.35"
        )
        .from(
          ".hero-stat-item",
          {
            y: 14,
            opacity: 0,
            scale: 0.96,
            duration: 0.45,
            stagger: 0.08,
            clearProps: "transform",
          },
          "-=0.25"
        );

      // Subtle scroll-triggered micro-reveal for section eyebrows
      gsap.utils.toArray<HTMLElement>(".gsap-eyebrow").forEach((el) => {
        gsap.from(el, {
          x: -14,
          opacity: 0,
          duration: 0.5,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        });
      });

      // Remove dead legacy student-cutout tweens; add clean responsive parallax via matchMedia
      const mm = gsap.matchMedia();

      mm.add("(min-width: 768px)", () => {
        gsap.to(".parallax-hero-copy", {
          yPercent: -14,
          ease: "none",
          scrollTrigger: {
            trigger: ".gsap-hero",
            start: "top top",
            end: "bottom top",
            scrub: 0.55,
          },
        });

        // Subtle bounded parallax so the photo never reveals an empty top/bottom edge
        gsap.fromTo(
          ".parallax-hero-media",
          { yPercent: -3, scale: 1.02 },
          {
            yPercent: 6,
            scale: 1.07,
            ease: "none",
            scrollTrigger: {
              trigger: ".gsap-hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.65,
            },
          }
        );
      });

      mm.add("(max-width: 767px)", () => {
        // Gentle, silky mobile parallax (no giant gap or jarring jump on touch scroll)
        gsap.to(".parallax-hero-copy", {
          y: -28,
          opacity: 0.85,
          ease: "none",
          scrollTrigger: {
            trigger: ".gsap-hero",
            start: "top top",
            end: "bottom top",
            scrub: 0.35,
          },
        });

        gsap.fromTo(
          ".parallax-hero-media",
          { yPercent: -2 },
          {
            yPercent: 4,
            ease: "none",
            scrollTrigger: {
              trigger: ".gsap-hero",
              start: "top top",
              end: "bottom top",
              scrub: 0.4,
            },
          }
        );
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
        className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+env(safe-area-inset-top,0px))] z-40 px-3 sm:top-4 sm:px-8"
      >
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-2 sm:gap-3">
          <motion.div
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="pointer-events-auto"
          >
            <Link href="/" className="inline-flex items-center">
              <BrandWordmark
                siteName={siteName}
                iconSize={32}
                variant={activeNav === "home" ? "light" : "default"}
              />
            </Link>
          </motion.div>

          <nav
            aria-label="Primary"
            className="pointer-events-auto hidden items-center gap-1 rounded-full border border-[#214A1E]/12 bg-[#E8EFE4]/88 p-1.5 shadow-[0_12px_34px_-14px_rgba(33,74,30,0.28)] backdrop-blur-md lg:flex"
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

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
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
            <div className="hidden md:block">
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
        </div>
      </motion.header>

      {/* Native-style Mobile & Tablet Floating Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-3 lg:hidden"
      >
        <div className="flex w-full max-w-[380px] items-center justify-between gap-1 rounded-full border border-[#214A1E]/15 bg-[#E8EFE4]/92 p-1.5 shadow-[0_14px_34px_-10px_rgba(21,36,20,0.34)] backdrop-blur-xl dark:border-[#E8EFE4]/15 dark:bg-[#162215]/92">
          {(
            [
              { id: "home", href: "#home", Icon: Home },
              { id: "about", href: "#about", Icon: Compass },
              { id: "roles", href: "#roles", Icon: Users },
              { id: "highlights", href: "#highlights", Icon: Layers },
            ] as const
          ).map(({ id, href, Icon }) => {
            const isActive = activeNav === id;
            return (
              <a
                key={id}
                href={href}
                onClick={(e) => handleNavClick(e, id)}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors active:scale-95",
                  isActive
                    ? "text-[#E8EFE4] dark:text-[#122111]"
                    : "text-[#214A1E]/80 dark:text-[#E8EFE4]/75"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-home-dock-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-[#214A1E] dark:bg-[#90B96D]"
                  />
                )}
                <Icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="truncate leading-none">{navLabels[id]}</span>
              </a>
            );
          })}
        </div>
      </nav>

      <CurtainRevealStage siteName={siteName} />

      <SmoothScroll>
        <div
          ref={containerRef}
          className="relative z-10 flex min-h-dvh flex-col transition-colors"
        >
          <main className="relative z-10 flex-1 bg-background">
            {/* 1. TRIAL FULL-BLEED CINEMATIC PHOTO HERO (easily revertible to sage + students cutout) */}
            <section
              id="home"
              className="gsap-hero relative flex h-svh max-h-[980px] min-h-[580px] flex-col justify-center overflow-hidden bg-[#152414] pt-[calc(4.5rem+env(safe-area-inset-top,0px))] pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:h-auto md:max-h-none md:min-h-[560px] md:py-24 lg:min-h-[calc(100svh-50px)] lg:py-20"
            >
              {/* Full-bleed Auto-Looping Carousel Background with Overscan Bleed (never exposes top/bottom edge on parallax) */}
              <div
                aria-hidden="true"
                className="parallax-hero-media pointer-events-none absolute -inset-y-[8%] inset-x-0 z-0 will-change-transform"
              >
                <AnimatePresence mode="sync" initial={false}>
                  <motion.div
                    key={HERO_SLIDES[heroSlide].src}
                    initial={{ opacity: 0, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1.02 }}
                    exit={{ opacity: 0 }}
                    transition={{
                      opacity: { duration: 1.1, ease: "easeInOut" },
                      scale: { duration: 5.5, ease: "easeOut" },
                    }}
                    className="absolute inset-0"
                  >
                    <Image
                      src={HERO_SLIDES[heroSlide].src}
                      alt=""
                      fill
                      priority={heroSlide === 0}
                      sizes="100vw"
                      className={cn("object-cover", HERO_SLIDES[heroSlide].pos)}
                    />
                  </motion.div>
                </AnimatePresence>
                {/* Deep Forest left-to-right gradient: crisp readable left text, clear students on right */}
                <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#0C1C0B]/92 via-[#152D14]/65 to-[#0C1C0B]/28" />
                <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0C1C0B]/75 via-transparent to-[#0C1C0B]/40" />
              </div>

              <div className="relative z-10 flex h-full w-full flex-col justify-between px-5 pt-4 pb-6 md:justify-center md:px-8 md:py-0">
                <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-between md:flex-none">
                  {/* Top / Main Headline Block — centered on Mobile, left-aligned on Tablet/Desktop */}
                  <div className="parallax-hero-copy my-auto max-w-2xl text-center will-change-transform md:my-0 md:text-left">
                    <h1 className="text-[36px] font-black leading-[1.06] tracking-[-0.035em] text-white sm:text-[48px] md:text-[56px] lg:text-[72px]">
                      <span className="hero-title-line block drop-shadow-[0_4px_18px_rgba(0,0,0,0.35)]">
                        {bn ? "সমন্বিত প্রাতিষ্ঠানিক" : "Unified Academic"}
                      </span>
                      <span className="hero-title-line relative mt-1.5 inline-block text-[#C9E2B3]">
                        <span className="relative z-10 drop-shadow-[0_4px_18px_rgba(0,0,0,0.3)]">
                          {bn ? "শিক্ষা ব্যবস্থাপনা।" : "Administration."}
                        </span>
                        <span
                          aria-hidden="true"
                          className="hero-highlight-bar absolute -bottom-0.5 left-0 right-0 z-0 h-[8px] origin-left rounded-full bg-[#90B96D]/45 sm:h-[11px] lg:h-[13px]"
                        />
                      </span>
                    </h1>

                    <p className="hero-subtitle-reveal mx-auto mt-4 max-w-md text-[14.5px] font-medium leading-[1.6] text-[#E8EFE4]/92 sm:mt-6 sm:max-w-lg sm:text-[17px] sm:leading-[1.75] md:mx-0">
                      <span className="sm:hidden">
                        {bn
                          ? "ভর্তি, উপস্থিতি, পরীক্ষা ও ফি—এক নিরাপদ ডিজিটাল প্ল্যাটফর্মে।"
                          : "Admissions, attendance, exams & fees — unified in one secure platform."}
                      </span>
                      <span className="hidden sm:inline">
                        {bn
                          ? "১ম থেকে ১২শ শ্রেণি পর্যন্ত স্কুল ও কলেজের জন্য নির্মিত একটি নিরাপদ ডিজিটাল প্ল্যাটফর্ম—যেখানে ভর্তি, দৈনিক উপস্থিতি, পরীক্ষা, ফি হিসাব এবং যাচাইকৃত একাডেমিক রেকর্ড এক জায়গায় পরিচালিত হয়।"
                          : "A secure digital platform built for Schools and Colleges from Class 1 to Class 12 — centralizing admissions, daily attendance, examinations, fee management, and verified academic records."}
                      </span>
                    </p>

                    {/* Mobile-Only Centered CTA Button (moved from top nav) */}
                    <div className="mt-7 flex justify-center md:hidden">
                      <Link
                        href="/login"
                        className="group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-full bg-[#E8EFE4] px-9 text-[15px] font-black tracking-[-0.01em] text-[#183816] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
                      >
                        <span className="h-2 w-2 rounded-full bg-[#214A1E]" />
                        {t("signIn")}
                      </Link>
                    </div>
                  </div>

                  {/* Animated Count-Up Stats Row — anchored cleanly near the bottom on Mobile */}
                  <div className="mx-auto mt-auto grid w-full max-w-md grid-cols-3 gap-4 border-t border-white/25 pt-5 text-center md:mx-0 md:mt-10 md:pt-6 md:text-left">
                    <div className="hero-stat-item">
                      <div className="text-[24px] font-black tracking-tight text-white tabular-nums sm:text-[28px]">
                        <AnimatedStatValue prefix="1–" target={12} bn={bn} />
                      </div>
                      <div className="mt-0.5 text-[11.5px] font-semibold text-[#C9E2B3] sm:text-[12.5px]">
                        {bn ? "শ্রেণি" : "Classes"}
                      </div>
                    </div>
                    <div className="hero-stat-item">
                      <div className="text-[24px] font-black tracking-tight text-white tabular-nums sm:text-[28px]">
                        <AnimatedStatValue target={100} suffix="%" bn={bn} />
                      </div>
                      <div className="mt-0.5 text-[11.5px] font-semibold text-[#C9E2B3] sm:text-[12.5px]">
                        {bn ? "নিরাপদ" : "Isolated"}
                      </div>
                    </div>
                    <div className="hero-stat-item">
                      <div className="text-[24px] font-black tracking-tight text-white tabular-nums sm:text-[28px]">
                        <AnimatedStatValue target={6} suffix="+" bn={bn} />
                      </div>
                      <div className="mt-0.5 text-[11.5px] font-semibold text-[#C9E2B3] sm:text-[12.5px]">
                        {bn ? "পোর্টাল" : "Portals"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Minimal Carousel Slide Indicators (tap to switch) */}
              <div
                aria-label="Hero slide indicators"
                className="absolute bottom-[calc(5.2rem+env(safe-area-inset-bottom,0px))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 lg:bottom-6 lg:left-auto lg:right-8 lg:translate-x-0"
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const active = idx === heroSlide;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`Show slide ${idx + 1}`}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        active
                          ? "w-7 bg-[#C9E2B3]"
                          : "w-2 bg-white/45 hover:bg-white/75"
                      )}
                    />
                  );
                })}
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

                  <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-8 sm:py-24 lg:py-36">
                <p className="gsap-eyebrow font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#335C30] sm:text-[11.5px] dark:text-[#90B96D]">
                  {bn ? "প্রাতিষ্ঠানিক লক্ষ্য" : "Institutional Mandate"}
                </p>
                {/* Mobile & Tablet Visual Diagram */}
                <div className="lg:hidden">
                  <h2 className="mt-2.5 text-[24px] font-black leading-[1.18] text-[#182317] sm:text-[32px] dark:text-[#E8EFE4]">
                    {bn
                      ? "১ম–১২শ শ্রেণি, একটি নিরাপদ প্ল্যাটফর্ম।"
                      : "Class 1–12, One Secure Platform."}
                  </h2>
                  <MobileVisionDiagram />
                </div>
                {/* Full-Width Horizontal S-Curve Flow Diagram (Desktop lg+) — replaces long paragraph */}
                <div className="mt-8 hidden lg:block">
                  <DesktopMandateGraphic />
                </div>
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
              <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-8 sm:py-20 lg:py-32">
                <div className="mb-8 flex flex-col justify-between gap-3 sm:mb-14 md:flex-row md:items-end">
                  <div>
                    <span className="gsap-eyebrow inline-block font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#335C30] sm:text-[11.5px] dark:text-[#90B96D]">
                      {bn ? "প্রাতিষ্ঠানিক পরিচালনা" : "Institutional Governance"}
                    </span>
                    <h2 className="mt-2 text-[26px] font-black leading-[1.12] text-[#214A1E] sm:mt-3 sm:text-[44px] lg:text-[52px] dark:text-[#E8EFE4]">
                      {bn ? "নির্ধারিত পোর্টালসমূহ।" : "Dedicated Portals."}
                    </h2>
                  </div>
                  <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground sm:text-[14.5px]">
                    {bn
                      ? "যেকোনো রোলে ট্যাপ করে দায়িত্ব দেখুন।"
                      : "Tap any role to view responsibilities."}
                  </p>
                </div>

                {/* Mobile & Tablet Interactive Role Map */}
                <div className="lg:hidden">
                  <MobileRolesDiagram />
                </div>
                {/* Desktop Editorial Accordion */}
                <div className="hidden lg:block">
                  <SplitRoleAccordion />
                </div>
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
              <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-8 sm:py-20 lg:py-32">
                <div className="mb-8 sm:mb-16">
                  <span className="gsap-eyebrow inline-block font-mono text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#335C30] sm:text-[11.5px] dark:text-[#90B96D]">
                    {bn ? "মূল সক্ষমতাসমূহ" : "Core Capabilities"}
                  </span>
                  <h2 className="mt-2 max-w-4xl text-[26px] font-black leading-[1.12] text-[#214A1E] sm:mt-3 sm:text-[44px] lg:text-[54px] dark:text-[#E8EFE4]">
                    {bn ? "স্কুল ও কলেজের জন্য নির্মিত।" : "Built for Schools & Colleges."}
                    <br />
                    <span className="text-[#90B96D]">
                      {bn ? "১ম থেকে ১২শ শ্রেণি।" : "Classes 1 through 12."}
                    </span>
                  </h2>
                </div>

                {/* Mobile & Tablet Visual Workflow Pipeline */}
                <div className="lg:hidden">
                  <MobilePlatformDiagram />
                </div>

                {/* Desktop Hairline Capability Rows */}
                <div className="hidden divide-y divide-[#214A1E]/15 border-y border-[#214A1E]/15 lg:block dark:divide-[#E8EFE4]/15 dark:border-[#E8EFE4]/15">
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
                      className="parallax-typo-row grid grid-cols-1 gap-2.5 py-6 will-change-transform md:grid-cols-12 md:items-baseline md:gap-5 md:py-12"
                    >
                      <span className="font-mono text-[11.5px] font-bold tracking-[0.2em] text-[#90B96D] md:col-span-2 md:text-[13px]">
                        {item.num}
                      </span>
                      <h3 className="text-[21px] font-black leading-[1.12] tracking-[-0.03em] text-[#214A1E] sm:text-[32px] lg:text-[38px] md:col-span-5 dark:text-[#E8EFE4]">
                        {item.title}
                      </h3>
                      <div className="md:col-span-5">
                        <p className="line-clamp-2 text-[13.5px] leading-[1.6] text-muted-foreground sm:line-clamp-none sm:text-[15px] sm:leading-[1.7]">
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

                {/* Desktop Hairline 3-Step Onboarding Strip */}
                <div className="parallax-steps-wrap relative mt-24 hidden lg:block">
                  <div className="mb-6 text-[#214A1E]/25 sm:mb-10 dark:text-[#E8EFE4]/20">
                    <ScrollDrawRail />
                  </div>
                  <div className="grid grid-cols-1 gap-6 sm:gap-10 md:grid-cols-3">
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

              {/* Minimal Carousel Slide Indicators (tap to switch) */}
              <div
                aria-label="Hero slide indicators"
                className="absolute bottom-[calc(5.2rem+env(safe-area-inset-bottom,0px))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 lg:bottom-6 lg:left-auto lg:right-8 lg:translate-x-0"
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const active = idx === heroSlide;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`Show slide ${idx + 1}`}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        active
                          ? "w-7 bg-[#C9E2B3]"
                          : "w-2 bg-white/45 hover:bg-white/75"
                      )}
                    />
                  );
                })}
              </div>
            </section>

            {/* 5. FULL-BLEED DEEP FOREST TYPOGRAPHIC CTA (No card container) */}
            <section className="parallax-cta-section overflow-hidden bg-[#214A1E] text-[#E8EFE4]">
              <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center justify-between gap-7 px-5 py-16 text-center sm:gap-10 sm:px-8 sm:py-24 lg:flex-row lg:items-end lg:py-32 lg:text-left">
                <div className="parallax-cta-text max-w-3xl will-change-transform">
                  <span className="gsap-eyebrow inline-block font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#90B96D] sm:text-[11.5px]">
                    {bn ? "প্রাতিষ্ঠানিক অ্যাক্সেস" : "Institutional Access"}
                  </span>
                  <h2 className="mt-3 text-[28px] font-black leading-[1.16] tracking-[-0.025em] text-white sm:mt-4 sm:text-[48px] lg:text-[70px] lg:leading-[1.12]">
                    {bn ? "প্রতিটি স্কুল ও কলেজের জন্য" : "Digital governance for"}
                    <br />
                    <span className="text-[#90B96D]">
                      {bn ? "আধুনিক ডিজিটাল ব্যবস্থাপনা।" : "every school & college."}
                    </span>
                  </h2>
                </div>

                <div className="flex shrink-0 items-center justify-center lg:justify-end">
                  <MagneticWrap strength={0.22}>
                    <motion.div
                      whileHover={{ scale: 1.045, y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: "spring", stiffness: 460, damping: 24 }}
                    >
                      <Link
                        href="/login"
                        className="inline-flex h-12 items-center justify-center rounded-full bg-[#E8EFE4] px-8 text-[14px] font-black tracking-[-0.01em] text-[#214A1E] transition-colors hover:bg-white sm:h-14 sm:px-10 sm:text-[15px]"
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
