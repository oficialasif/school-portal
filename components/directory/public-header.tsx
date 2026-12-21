"use client";

import Link from "next/link";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { Link000 } from "@/components/ui/skiper-ui/skiper40";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { ThemeToggle } from "@/components/shared/theme-provider";
import { NavbarSchoolSearch } from "@/components/shared/navbar-school-search";
import { MagneticWrap } from "@/components/shared/gsap-effects";

const NAV_LINKS = [
  { href: "/#home", labelKey: "home" },
  { href: "/#about", labelKey: "about" },
  { href: "/#features", labelKey: "features" },
  { href: "/#security", labelKey: "security" },
  { href: "/#how-it-works", labelKey: "howItWorks" },
];

export function PublicHeader({ siteName }: { siteName: string }) {
  const { t } = useLanguage();

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-[#FFF3EC]/95 backdrop-blur-md dark:bg-[#101413]/95">
      <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between px-5 sm:px-8">
        <Link href="/" className="inline-flex items-center">
          <BrandWordmark siteName={siteName} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <Link000
              key={item.href}
              href={item.href}
              className="flex items-center gap-1.5 text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t(item.labelKey)}
            </Link000>
          ))}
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
  );
}
