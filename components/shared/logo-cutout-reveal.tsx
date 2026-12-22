"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const SESSION_KEY = "hsms_text_cutout_revealed_v5";

/**
 * Horizontal Bold Word-Bounce + Last-Word Cutout Zoom Reveal Preloader.
 * 1. Displays "SCHOOL PORTAL" horizontally on a single bold line.
 * 2. Each word bounces/jumps into place one by one ("lafay asbe").
 * 3. Smoothly opens as an SVG mask cutout and zooms straight out of the LAST word
 *    into the main screen (zero fade-out).
 */
export function LogoCutoutReveal({ siteName }: { siteName: string }) {
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const htmlWordRef = useRef<HTMLDivElement>(null);
  const maskTextGroupRef = useRef<SVGGElement>(null);
  const maskCircleRef = useRef<SVGCircleElement>(null);

  const displayText = (siteName || "SCHOOL PORTAL").trim().toUpperCase();
  const words = displayText.split(/\s+/).filter(Boolean);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") return;
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Continue if sessionStorage is unavailable
    }

    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const overlay = overlayRef.current;
    const htmlWord = htmlWordRef.current;
    const maskTextGroup = maskTextGroupRef.current;
    const maskCircle = maskCircleRef.current;
    if (!overlay || !htmlWord || !maskTextGroup || !maskCircle) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const ctx = gsap.context(() => {
      const bounceWords = htmlWord.querySelectorAll(".bounce-word");

      gsap.set(bounceWords, {
        y: 80,
        scale: 0.88,
        opacity: 0,
        transformOrigin: "50% 100%",
      });

      // Aim zoom origin straight at the center of the LAST word on the horizontal line
      gsap.set(maskTextGroup, {
        opacity: 0,
        scale: 1,
        transformOrigin: "995px 450px",
      });
      gsap.set(maskCircle, { attr: { r: 0 } });

      const tl = gsap.timeline({
        onComplete: () => {
          document.body.style.overflow = prevOverflow;
          setVisible(false);
        },
      });

      // 1. Word-by-word lively bounce-in ("ekta ekta kore lafay asbe")
      tl.to(
        bounceWords,
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.62,
          stagger: 0.22,
          ease: "back.out(2.1)",
        },
        0.08
      )
        // Subtle extra hop settle on each word for playful premium feel
        .to(
          bounceWords,
          {
            y: -10,
            duration: 0.14,
            stagger: 0.22,
            yoyo: true,
            repeat: 1,
            ease: "power1.inOut",
          },
          0.32
        )
        // 2. Seamlessly switch into the pure transparent cutout window
        .set(maskTextGroup, { opacity: 1 }, "+=0.18")
        .to(
          htmlWord,
          {
            opacity: 0,
            duration: 0.2,
            ease: "power2.in",
          },
          "<"
        )
        // 3. Smoothly zoom directly through the LAST word into the main screen (zero fade-out)
        .to(
          maskTextGroup,
          {
            scale: 78,
            duration: 1.05,
            ease: "expo.inOut",
          },
          "+=0.06"
        )
        // Ensures the final frame clears 100% cleanly past any inner letter gap
        .to(
          maskCircle,
          {
            attr: { r: 1200 },
            duration: 0.42,
            ease: "power3.in",
          },
          "-=0.4"
        );
    }, overlayRef);

    return () => {
      document.body.style.overflow = prevOverflow;
      ctx.revert();
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden pointer-events-none"
    >
      {/* Fullscreen Deep Forest Curtain with Horizontal Bold Text Cutout */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <mask id="hsms-horizontal-text-mask">
            <rect width="1440" height="900" fill="white" />
            <g ref={maskTextGroupRef}>
              <text
                x="720"
                y="450"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="148"
                fontWeight="900"
                letterSpacing="-0.04em"
                stroke="black"
                strokeWidth="8"
                strokeLinejoin="round"
                style={{
                  fontFamily: "var(--font-sans), system-ui, sans-serif",
                  paintOrder: "stroke fill",
                }}
                fill="black"
              >
                {displayText}
              </text>
            </g>
            <circle ref={maskCircleRef} cx="995" cy="450" r="0" fill="black" />
          </mask>
        </defs>

        <rect
          width="1440"
          height="900"
          fill="#214A1E"
          mask="url(#hsms-horizontal-text-mask)"
        />
      </svg>

      {/* Single Horizontal Bold Line — Words bounce in one by one */}
      <div
        ref={htmlWordRef}
        className="relative z-10 flex w-full max-w-[1440px] select-none items-center justify-center gap-[0.26em] whitespace-nowrap px-6 font-sans font-black leading-none tracking-[-0.04em]"
        style={{ fontSize: "clamp(2.4rem, 9.8vw, 9.2rem)" }}
      >
        {words.map((word, idx) => (
          <span
            key={`${word}-${idx}`}
            className="bounce-word inline-block will-change-transform"
            style={{
              color: idx === words.length - 1 ? "#90B96D" : "#E8EFE4",
            }}
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}
