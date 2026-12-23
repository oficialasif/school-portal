"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const SESSION_KEY = "hsms_preloader_count_v2";
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Fast, GPU-accelerated Preloader:
 * - Smooth 0 → 100 numeric counter
 * - `SchoolPortal` text sweeping cleanly from left to right across the screen
 * - Crisp left-to-right progress bar
 * - Snappy curtain exit (plays once per browser session, respects reduced-motion)
 */
export function LogoCutoutReveal({ siteName }: { siteName: string }) {
  const [phase, setPhase] = useState<"idle" | "loading" | "exit" | "done">("idle");
  const [progress, setProgress] = useState(0);

  const displayText = (siteName || "SchoolPortal").trim().replace(/\s+/g, "");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const shouldSkip = (() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return true;
      }
      try {
        if (window.sessionStorage.getItem(SESSION_KEY) === "1") {
          return true;
        }
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      return false;
    })();

    const id = window.requestAnimationFrame(() => {
      setPhase(shouldSkip ? "done" : "loading");
    });

    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (phase !== "loading") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const duration = 1200; // snappy 1.2s total
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out cubic so 0->100 feels brisk and responsive
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          setPhase("exit");
        }, 140);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  if (phase === "idle" || phase === "done") return null;

  // Map progress (0..100) to a horizontal left-to-right sweep across viewport
  const sweepPercent = -12 + (progress / 100) * 24;

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.body.style.overflow = "";
        setPhase("done");
      }}
    >
      {phase === "loading" && (
        <motion.div
          key="count-sweep-preloader"
          role="status"
          aria-label={`Loading ${displayText} ${progress}%`}
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.55, ease: EASE }}
          className="fixed inset-0 z-[120] flex flex-col justify-between overflow-hidden bg-[#122411] p-6 sm:p-10 select-none"
        >
          {/* Top Brand Tag */}
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-[#C9E2B3]/70">
            <span>{displayText}</span>
            <span>Initializing</span>
          </div>

          {/* Center Left-to-Right Sweeping Brand Text */}
          <div className="relative flex w-full items-center justify-center overflow-hidden py-8">
            <motion.div
              style={{
                transform: `translate3d(${sweepPercent}vw, 0, 0)`,
              }}
              className="relative whitespace-nowrap text-[clamp(2.8rem,10vw,8.5rem)] font-black tracking-[-0.04em] leading-none will-change-transform"
            >
              {/* Faint base text */}
              <span className="text-[#E8EFE4]/12">{displayText}</span>

              {/* Bright left-to-right revealed overlay synced with 0–100 count */}
              <span
                aria-hidden="true"
                style={{
                  clipPath: `inset(0 ${100 - progress}% 0 0)`,
                }}
                className="absolute inset-0 bg-gradient-to-r from-[#E8EFE4] via-[#C9E2B3] to-[#90B96D] bg-clip-text text-transparent"
              >
                {displayText}
              </span>
            </motion.div>
          </div>

          {/* Bottom 0–100 Counter + Left-to-Right Progress Bar */}
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#C9E2B3]/65">
                Loading Experience
              </span>
              <span className="font-mono text-[clamp(2.5rem,7vw,5.25rem)] font-bold leading-none tracking-[-0.04em] text-[#E8EFE4] tabular-nums">
                {String(progress).padStart(2, "0")}
                <span className="ml-1 text-[0.42em] font-semibold text-[#90B96D]">
                  %
                </span>
              </span>
            </div>

            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/12">
              <div
                style={{ transform: `scaleX(${progress / 100})`, transformOrigin: "0% 50%" }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#90B96D] to-[#E8EFE4] will-change-transform"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
