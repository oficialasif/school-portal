import Link from "next/link";
import { ArrowLeft, Home, LogIn } from "lucide-react";
import { BrandWordmark } from "@/components/shared/brand-wordmark";

export const metadata = {
  title: "Page Not Found",
  description: "The page you are looking for does not exist or has been moved.",
};

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#E8EFE4] via-[#EFF4EC] to-background px-4 py-8 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-8 dark:from-[#161c1b] dark:via-[#121716] dark:to-background">
      {/* Clickable Brand Logo */}
      <header className="relative z-10 flex w-full max-w-[1280px] items-center justify-center">
        <Link href="/" className="inline-flex items-center">
          <BrandWordmark siteName="School Portal" iconSize={32} />
        </Link>
      </header>

      {/* Center 404 Content */}
      <section className="relative z-10 my-auto flex w-full max-w-lg flex-col items-center py-12 text-center">
        <span className="font-mono text-[12px] font-bold uppercase tracking-[0.22em] text-[#335C30] dark:text-[#90B96D]">
          Error 404
        </span>
        <div className="mt-2 font-sans text-[clamp(5rem,20vw,8.5rem)] font-black leading-none tracking-[-0.06em] text-[#214A1E] dark:text-[#E8EFE4]">
          404
        </div>
        <h1 className="mt-3 text-[24px] font-extrabold leading-tight tracking-[-0.025em] text-foreground sm:text-[30px]">
          Page not found
        </h1>
        <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-muted-foreground sm:text-[15.5px]">
          The page you are looking for doesn&apos;t exist, was moved, or requires a different
          account to access.
        </p>

        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#214A1E] px-7 text-[14px] font-bold text-[#E8EFE4] shadow-[0_12px_28px_-12px_rgba(33,74,30,0.5)] transition-colors hover:bg-[#335C30]"
          >
            <Home className="h-4 w-4" strokeWidth={2} />
            Back to Home
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-7 text-[14px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <LogIn className="h-4 w-4" strokeWidth={2} />
            Sign In
          </Link>
        </div>

        <Link
          href="/verify"
          className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#214A1E] hover:text-[#335C30] dark:text-[#90B96D]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Verify an official document
        </Link>
      </section>

      <footer className="relative z-10 text-center text-[12.5px] font-medium text-muted-foreground">
        © 2027 School Portal ·{" "}
        <a
          href="mailto:contact@schoolportal.edu.bd"
          className="underline underline-offset-4 hover:text-foreground"
        >
          contact@schoolportal.edu.bd
        </a>
      </footer>
    </main>
  );
}
