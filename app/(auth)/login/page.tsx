import type { Metadata } from "next";
import Link from "next/link";
import { ensureSiteConfig } from "@/lib/db/context";
import { LoginForm } from "@/components/auth/login-form";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { LanguageSwitcher } from "@/lib/i18n/language-context";
import { ThemeToggle } from "@/components/shared/theme-provider";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in securely to your School Portal workspace as Admin, Principal, Teacher, Accountant, Student, or Guardian.",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const siteConfig = await ensureSiteConfig().catch(() => null);
  const siteName = siteConfig?.siteName ?? "School Portal";

  return (
    <main className="dashboard-typography relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#E8EFE4] via-[#EFF4EC] to-background px-4 py-6 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:py-8 dark:from-[#161c1b] dark:via-[#121716] dark:to-background">
      {/* Subtle decorative ambient blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[360px] w-[680px] -translate-x-1/2 rounded-full bg-[#214A1E]/[0.08] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/4 h-[260px] w-[420px] rounded-full bg-[#90B96D]/[0.08] blur-3xl"
      />

      {/* Brand Wordmark + Theme/Language Toggles (clean side-by-side on mobile, centered logo on desktop) */}
      <header className="relative z-10 flex w-full items-center justify-between gap-2 pt-1 sm:justify-center sm:pt-2">
        <Link href="/" className="inline-flex shrink-0 items-center">
          <BrandWordmark siteName={siteName} iconSize={30} className="sm:text-[22px]" />
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:fixed sm:right-5 sm:top-[calc(1.25rem+env(safe-area-inset-top,0px))] sm:z-20 sm:gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </header>

      {/* Centered Sign In Form */}
      <section className="relative z-10 my-auto w-full max-w-[400px] py-10">
        <h1 className="mb-7 text-center text-[30px] font-extrabold leading-tight tracking-[-0.03em] text-foreground">
          Sign in
        </h1>
        <LoginForm />
      </section>

      {/* Minimal Footer */}
      <footer className="relative z-10 flex items-center justify-center gap-5 pb-1 text-[12px] text-muted-foreground">
        <Link href="/privacy" className="hover:text-foreground">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-foreground">
          Terms
        </Link>
      </footer>
    </main>
  );
}
