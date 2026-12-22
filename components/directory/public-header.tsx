"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { Link000 } from "@/components/ui/skiper-ui/skiper40";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { NavbarSchoolSearch } from "@/components/shared/navbar-school-search";
import { MagneticWrap } from "@/components/shared/gsap-effects";

const EASE = [0.22, 1, 0.36, 1] as const;

export function PublicHeader({ siteName }: { siteName: string }) {
  const { locale, t } = useLanguage();
  const [navVisible, setNavVisible] = useState(true);
  const navItems = [
    { href: "/#home", label: locale === "bn" ? "হোম" : "Home" },
    { href: "/#about", label: locale === "bn" ? "লক্ষ্য" : "Vision" },
    { href: "/#roles", label: locale === "bn" ? "পোর্টালসমূহ" : "Roles" },
    { href: "/#highlights", label: locale === "bn" ? "প্ল্যাটফর্ম" : "Platform" },
  ];

  useEffect(() => {
    if (typeof window === "undefined") return;
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const delta = scrollY - lastScrollY;
      if (scrollY < 80) {
        setNavVisible(true);
      } else if (delta > 4) {
        setNavVisible(false);
      } else if (delta < -4) {
        setNavVisible(true);
      }
      lastScrollY = scrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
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
            <BrandWordmark siteName={siteName} iconSize={32} />
          </Link>
        </motion.div>

        <nav
          aria-label="Primary"
          className="pointer-events-auto hidden items-center gap-1 rounded-full border border-[#214A1E]/12 bg-[#E8EFE4]/88 p-1.5 shadow-[0_12px_34px_-14px_rgba(33,74,30,0.28)] backdrop-blur-md lg:flex"
        >
          {navItems.map((item) => (
            <Link000
              key={item.href}
              href={item.href}
              className="relative rounded-full px-4 py-1.5 text-[13px] font-semibold text-[#214A1E] transition-colors hover:bg-[#214A1E]/10 hover:text-[#152414]"
            >
              {item.label}
            </Link000>
          ))}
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
          <MagneticWrap strength={0.18}>
            <motion.div
              whileHover={{ scale: 1.045, y: -1 }}
              whileTap={{ scale: 0.96, y: 0 }}
              transition={{ type: "spring", stiffness: 460, damping: 24 }}
            >
              <Link
                href="/login"
                className="group relative inline-flex h-9 items-center justify-center overflow-hidden rounded-full bg-[#214A1E] px-4 text-[12px] font-bold tracking-[-0.01em] text-[#E8EFE4] shadow-[0_12px_28px_-12px_rgba(33,74,30,0.55)] transition-colors duration-200 hover:bg-[#335C30] sm:h-10 sm:px-6 sm:text-[13px]"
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
  );
}
