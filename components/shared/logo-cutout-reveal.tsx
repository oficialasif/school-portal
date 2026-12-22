"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const SESSION_KEY = "hsms_liquid_word_loader_v1";
const EASE = [0.22, 1, 0.36, 1] as const;

const COLLAB_CURSORS = [
  {
    name: "Principal",
    color: "#90B96D",
    textColor: "#122111",
    keyframesX: ["-34%", "-18%", "-8%", "4%", "-22%", "60%"],
    keyframesY: ["32px", "-28px", "18px", "-24px", "10px", "-120px"],
  },
  {
    name: "Teacher",
    color: "#E8EFE4",
    textColor: "#183816",
    keyframesX: ["36%", "12%", "-6%", "18%", "34%", "80%"],
    keyframesY: ["-30px", "26px", "-16px", "20px", "-8px", "-140px"],
  },
  {
    name: "Student",
    color: "#5EA39E",
    textColor: "#FFFFFF",
    keyframesX: ["-4%", "24%", "8%", "-16%", "10%", "-70%"],
    keyframesY: ["48px", "-12px", "30px", "-32px", "18px", "120px"],
  },
] as const;

function CursorArrow({ color }: { color: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
      aria-hidden="true"
    >
      <path
        d="M5 3L19 10.5L12.2 12.6L9.5 19.5L5 3Z"
        fill={color}
        stroke="#0F1B0E"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Liquid Word Loader Preloader (built with Framer Motion):
 * - Bold `SCHOOL PORTAL` typography filled by a rising animated liquid SVG wave
 * - Collaborative role cursors (`Principal`, `Teacher`, `Student`) gliding smoothly across the word
 * - Smooth numeric progress counter (0% -> 100%)
 * - Crisp upward curtain slide exit across mobile, tablet & desktop
 */
export function LogoCutoutReveal({ siteName }: { siteName: string }) {
  const [phase, setPhase] = useState<"idle" | "loading" | "exit" | "done">("idle");
  const [progress, setProgress] = useState(0);

  const displayText = (siteName || "SCHOOL PORTAL").trim().toUpperCase();

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }

    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") {
        setPhase("done");
        return;
      }
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }

    setPhase("loading");
  }, []);

  useEffect(() => {
    if (phase !== "loading") return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const duration = 2100;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2.4);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          setPhase("exit");
        }, 180);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  if (phase === "idle" || phase === "done") return null;

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.body.style.overflow = "";
        setPhase("done");
      }}
    >
      {phase === "loading" && (
        <motion.div
          key="liquid-word-loader"
          role="status"
          aria-label="Loading School Portal"
          initial={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.72, ease: EASE }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#122411] px-4 select-none"
        >
          {/* Subtle ambient radial matcha glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-[340px] w-[340px] rounded-full bg-[#90B96D]/12 blur-3xl sm:h-[520px] sm:w-[520px]"
          />

          {/* Center Liquid Word Stage */}
          <div className="relative flex w-full max-w-[960px] flex-col items-center justify-center">
            {/* Animated SVG Liquid Wave Fill clipped inside crisp bold typography */}
            <svg
              viewBox="0 0 1000 180"
              className="relative z-10 h-auto w-full max-w-[920px] overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <clipPath id="liquid-word-clip">
                  <text
                    x="500"
                    y="108"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="112"
                    fontWeight="900"
                    letterSpacing="-0.03em"
                    style={{
                      fontFamily: "var(--font-sans), system-ui, sans-serif",
                    }}
                  >
                    {displayText}
                  </text>
                </clipPath>
                <linearGradient id="liquid-fill-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C9E2B3" />
                  <stop offset="45%" stopColor="#90B96D" />
                  <stop offset="100%" stopColor="#5E9144" />
                </linearGradient>
              </defs>

              {/* Ghost Outlined Base Text */}
              <text
                x="500"
                y="108"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="112"
                fontWeight="900"
                letterSpacing="-0.03em"
                fill="rgba(232, 239, 228, 0.12)"
                stroke="rgba(201, 226, 179, 0.3)"
                strokeWidth="1.5"
                style={{
                  fontFamily: "var(--font-sans), system-ui, sans-serif",
                }}
              >
                {displayText}
              </text>

              {/* Rising Liquid Wave clipped inside the word letters */}
              <g clipPath="url(#liquid-word-clip)">
                <motion.g
                  initial={{ y: 175 }}
                  animate={{ y: 175 - (progress / 100) * 185 }}
                  transition={{ ease: "linear", duration: 0.08 }}
                >
                  {/* Back translucent wave */}
                  <motion.path
                    d="M -200 18 Q -100 0, 0 18 T 200 18 T 400 18 T 600 18 T 800 18 T 1000 18 T 1200 18 T 1400 18 L 1400 280 L -200 280 Z"
                    fill="#E8EFE4"
                    fillOpacity="0.35"
                    animate={{ x: [0, -200] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                  />
                  {/* Front lush matcha liquid wave */}
                  <motion.path
                    d="M -200 22 Q -100 40, 0 22 T 200 22 T 400 22 T 600 22 T 800 22 T 1000 22 T 1200 22 T 1400 22 L 1400 280 L -200 280 Z"
                    fill="url(#liquid-fill-grad)"
                    animate={{ x: [-200, 0] }}
                    transition={{ duration: 1.25, repeat: Infinity, ease: "linear" }}
                  />
                </motion.g>
              </g>
            </svg>

            {/* Collaborative Animated Cursors gliding across the word */}
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              {COLLAB_CURSORS.map((cursor, idx) => (
                <motion.div
                  key={cursor.name}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{
                    opacity: [0, 1, 1, 1, 1, 0],
                    scale: [0.7, 1, 1, 1, 0.95, 0.8],
                    x: [...cursor.keyframesX],
                    y: [...cursor.keyframesY],
                  }}
                  transition={{
                    duration: 2.2,
                    delay: idx * 0.12,
                    ease: EASE,
                    times: [0, 0.15, 0.4, 0.65, 0.88, 1],
                  }}
                  className="absolute flex items-start gap-1"
                >
                  <CursorArrow color={cursor.color} />
                  <span
                    className="mt-2.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold shadow-md sm:text-[11px]"
                    style={{
                      backgroundColor: cursor.color,
                      color: cursor.textColor,
                    }}
                  >
                    {cursor.name}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Crisp Bottom Progress Counter */}
          <div className="relative z-10 mt-8 flex w-full max-w-[260px] flex-col items-center gap-2.5 sm:mt-10 sm:max-w-[320px]">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
              <motion.div
                className="h-full rounded-full bg-[#C9E2B3]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex w-full items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C9E2B3]/85">
              <span>Loading</span>
              <span className="tabular-nums text-white">{progress}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
