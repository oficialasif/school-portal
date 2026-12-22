"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BriefcaseBusiness, Check, Copy, Mail } from "lucide-react";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import { Link000, Link001 } from "@/components/ui/skiper-ui/skiper40";
import { useLanguage } from "@/lib/i18n/language-context";

export function CurtainRevealStage({ siteName }: { siteName: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const giantLabel = (siteName || "SchoolPortal").replace(/\s+/g, "").toUpperCase();
  const letters = Array.from(giantLabel);
  const splitIndex = giantLabel === "SCHOOLPORTAL" ? 6 : Math.ceil(letters.length / 2);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const stage = stageRef.current;
    if (!stage) return;

    const els = letterRefs.current.filter((el): el is HTMLSpanElement => Boolean(el));
    if (els.length === 0) return;

    // GSAP quickTo for silky 60/120fps magnetic breakable letters (zero React re-renders)
    const BASE_SCALE_Y = 1.32;
    const controllers = els.map((el) => {
      gsap.set(el, { scaleX: 1, scaleY: BASE_SCALE_Y });
      return {
        el,
        x: gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" }),
        rot: gsap.quickTo(el, "rotation", { duration: 0.5, ease: "power3.out" }),
        scaleX: gsap.quickTo(el, "scaleX", { duration: 0.4, ease: "power3.out" }),
        scaleY: gsap.quickTo(el, "scaleY", { duration: 0.4, ease: "power3.out" }),
      };
    });

    const resetAll = () => {
      for (let i = 0; i < controllers.length; i += 1) {
        const ctrl = controllers[i];
        ctrl.x(0);
        ctrl.y(0);
        ctrl.rot(0);
        ctrl.scaleX(1);
        ctrl.scaleY(BASE_SCALE_Y);
      }
    };

    const RADIUS = 240;

    const handleMouseMove = (e: MouseEvent) => {
      const stageRect = stage.getBoundingClientRect();
      const insideStage =
        e.clientY >= stageRect.top - 40 && e.clientY <= stageRect.bottom + 20;

      if (!insideStage) {
        resetAll();
        return;
      }

      const mx = e.clientX;
      const my = e.clientY;

      for (let i = 0; i < controllers.length; i += 1) {
        const ctrl = controllers[i];
        const rect = ctrl.el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        const dx = mx - cx;
        const dy = my - cy;
        const dist = Math.hypot(dx, dy);

        if (dist < RADIUS) {
          const power = 1 - dist / RADIUS;
          const eased = power * power;
          const bump = 1 + 0.16 * eased;
          ctrl.x(dx * eased * 0.58);
          ctrl.y(dy * eased * 0.72);
          ctrl.rot((dx / RADIUS) * 24 * eased);
          ctrl.scaleX(bump);
          ctrl.scaleY(BASE_SCALE_Y * bump);
        } else {
          ctrl.x(0);
          ctrl.y(0);
          ctrl.rot(0);
          ctrl.scaleX(1);
          ctrl.scaleY(BASE_SCALE_Y);
        }
      }
    };

    const handleMouseLeave = () => {
      resetAll();
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseout", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseout", handleMouseLeave);
    };
  }, [giantLabel]);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="fixed inset-x-0 bottom-0 z-0 flex h-[280px] w-full flex-col items-center justify-center overflow-hidden bg-[#152414] px-4 sm:h-[340px] lg:h-[390px]"
    >
      {/* Pure Kinetic Typography — Extra Bold, Larger, Magnetic Breakable Letters */}
      <div className="relative z-10 flex w-full max-w-[1440px] flex-col items-center text-center">
        <p className="mb-6 font-mono text-[10px] uppercase tracking-[0.44em] text-[#E8EFE4]/45 sm:text-[11px]">
          Unified Education Platform
        </p>

        <div className="flex w-full select-none items-center justify-center whitespace-nowrap py-6">
          {letters.map((char, idx) => {
            const isOrange = idx >= splitIndex;
            return (
              <span
                key={`${char}-${idx}`}
                ref={(el) => {
                  letterRefs.current[idx] = el;
                }}
                style={{
                  WebkitTextStroke: isOrange ? "3px #90B96D" : "3px rgba(232,239,228,0.96)",
                  paintOrder: "stroke fill",
                }}
                className={`inline-block origin-center cursor-default px-[0.02em] font-sans text-[clamp(2.5rem,9.9vw,10.2rem)] font-black leading-[0.8] tracking-[-0.04em] will-change-transform ${
                  isOrange ? "text-[#90B96D]" : "text-[#E8EFE4]"
                }`}
              >
                {char}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CurtainFooter({
  siteName,
  includeRevealStage = true,
}: {
  siteName: string;
  includeRevealStage?: boolean;
}) {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const CONTACT_EMAIL = "contact@schoolportal.edu.bd";

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      // Fallback for older browsers / non-HTTPS contexts
      const input = document.createElement("textarea");
      input.value = CONTACT_EMAIL;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setEmailCopied(true);
    window.setTimeout(() => setEmailCopied(false), 2000);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <>
      {/* MAIN FOOTER — opaque z-20 sheet that slides up over the fixed reveal stage */}
      <footer className="relative z-20 border-t border-border bg-[#E8EFE4] shadow-[0_32px_70px_-16px_rgba(21,36,20,0.65)] dark:bg-[#121D11]">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-12 lg:py-16">
          {/* Brand & Contact */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center">
              <BrandWordmark siteName={siteName} />
            </Link>
            <p className="mt-3.5 max-w-sm text-[13.5px] leading-[1.7] text-muted-foreground">
              {t("footerDesc")}
            </p>
            <div className="mt-6">
              <span className="block font-mono text-[10.5px] uppercase tracking-[0.2em] text-muted-foreground">
                Contact
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold tracking-tight text-foreground transition-colors hover:text-[#214A1E] dark:hover:text-[#90B96D]"
                >
                  <Mail className="h-4 w-4 text-[#214A1E] dark:text-[#90B96D]" strokeWidth={1.9} />
                  <span>{CONTACT_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy contact email"
                  className={`relative inline-flex h-7 items-center gap-1.5 overflow-hidden rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
                    emailCopied
                      ? "border-[#214A1E]/40 bg-[#B6CBA5]/45 text-[#214A1E] dark:border-[#90B96D]/40 dark:bg-[#90B96D]/20 dark:text-[#E8EFE4]"
                      : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {emailCopied ? (
                      <motion.span
                        key="copied"
                        initial={{ opacity: 0, y: 6, scale: 0.92 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.92 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-flex items-center gap-1"
                      >
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                        Copied
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-flex items-center gap-1"
                      >
                        <Copy className="h-3 w-3" strokeWidth={2} />
                        Copy
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <div className="text-[13px] font-bold tracking-wide text-foreground">
              {t("footerPlatform")}
            </div>
            <ul className="mt-3.5 space-y-2.5 text-[13px] text-muted-foreground">
              <li>
                <Link000 href="/#home" className="w-fit hover:text-foreground">
                  Home
                </Link000>
              </li>
              <li>
                <Link000 href="/#about" className="w-fit hover:text-foreground">
                  Vision
                </Link000>
              </li>
              <li>
                <Link000 href="/#roles" className="w-fit hover:text-foreground">
                  Roles
                </Link000>
              </li>
              <li>
                <Link000 href="/#highlights" className="w-fit hover:text-foreground">
                  Platform
                </Link000>
              </li>
            </ul>
          </div>

          {/* Directory & Legal */}
          <div className="lg:col-span-2">
            <div className="text-[13px] font-bold tracking-wide text-foreground">
              {t("footerLegal")}
            </div>
            <ul className="mt-3.5 space-y-2.5 text-[13px] text-muted-foreground">
              <li>
                <Link000 href="/admissions/track" className="w-fit hover:text-foreground">
                  Track Admission
                </Link000>
              </li>
              <li>
                <Link000 href="/verify" className="w-fit hover:text-foreground">
                  Verify Document
                </Link000>
              </li>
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
            </ul>
          </div>

          {/* Newsletter — Pure Editorial Typography (no card box) */}
          <div className="lg:col-span-4">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#214A1E] dark:text-[#90B96D]">
              Newsletter
            </span>
            <h3 className="mt-2 text-[22px] font-extrabold leading-[1.2] tracking-[-0.025em] text-foreground">
              Stay ahead with platform updates.
            </h3>
            <p className="mt-2 max-w-sm text-[13px] leading-[1.65] text-muted-foreground">
              Receive admission cycle notices, feature releases, and institutional updates—sent
              only when it matters.
            </p>

            {subscribed ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-[#214A1E] dark:text-[#90B96D]"
              >
                <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
                <span>You&apos;re subscribed. Thank you!</span>
              </motion.div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="mt-5 flex items-center gap-2 border-b border-foreground/25 pb-2 transition-colors focus-within:border-[#214A1E] dark:focus-within:border-[#90B96D]"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Newsletter email"
                  className="h-9 flex-1 bg-transparent text-[13.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Subscribe to newsletter"
                  className="group inline-flex h-9 shrink-0 items-center gap-1.5 text-[12.5px] font-bold uppercase tracking-[0.08em] text-foreground transition-colors hover:text-[#214A1E] dark:hover:text-[#90B96D]"
                >
                  <span>Subscribe</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t border-border/80">
          <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-3 px-5 py-4 text-[12px] text-muted-foreground sm:px-8">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                © {new Date().getFullYear()} {siteName}. {t("rightsReserved")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span>{t("developedBy")}</span>
              <Link001
                href="https://oficialasif.vercel.app"
                className="inline-flex items-center gap-1.5 font-semibold text-foreground hover:text-[#214A1E] dark:hover:text-[#90B96D]"
              >
                <BriefcaseBusiness className="h-3.5 w-3.5 text-[#214A1E] dark:text-[#90B96D]" strokeWidth={2} />
                <span>Asif Mahmud</span>
              </Link001>
            </div>
          </div>
        </div>
      </footer>

      {/* TRANSPARENT CURTAIN SPACER — scrolling down pulls the main footer up to reveal the fixed stage */}
      <div aria-hidden="true" className="h-[280px] w-full sm:h-[340px] lg:h-[390px]" />

      {includeRevealStage && <CurtainRevealStage siteName={siteName} />}
    </>
  );
}
