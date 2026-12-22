"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Reusable GSAP quickTo magnetic wrapper with subtle click press rebound.
 * Zero React re-renders on mousemove — silky on 60Hz–144Hz+ displays.
 */
export function MagneticWrap({
  children,
  strength = 0.28,
  className = "",
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      xTo(dx * strength);
      yTo(dy * strength);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    const onDown = () => {
      gsap.to(el, { scale: 0.96, duration: 0.12, ease: "power2.out" });
    };

    const onUp = () => {
      gsap.to(el, { scale: 1, duration: 0.28, ease: "back.out(2)" });
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("mousedown", onDown);
    el.addEventListener("mouseup", onUp);

    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("mousedown", onDown);
      el.removeEventListener("mouseup", onUp);
    };
  }, [strength]);

  return (
    <div ref={ref} className={`inline-flex will-change-transform ${className}`}>
      {children}
    </div>
  );
}

/**
 * Word-by-word scroll-scrubbed opacity reveal (like SplitText + ScrollTrigger scrub).
 */
export function ScrollScrubText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const words = text.split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const wordEls = el.querySelectorAll(".scrub-word");
    if (wordEls.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        wordEls,
        { opacity: 0.22 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            end: "bottom 58%",
            scrub: 0.5,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [text]);

  return (
    <span ref={containerRef} className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="scrub-word inline-block">
          {word}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  );
}

/**
 * Horizontal SVG rail that draws smoothly on scroll (DrawSVG-style).
 */
export function ScrollDrawRail({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const line = svg.querySelector<SVGLineElement>("line");
    if (!line) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        line,
        { strokeDashoffset: 100 },
        {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: svg,
            start: "top 88%",
            end: "top 48%",
            scrub: 0.4,
          },
        }
      );
    }, svgRef);

    return () => ctx.revert();
  }, []);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 100 2"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none h-[2px] w-full ${className}`}
    >
      <line
        x1="0"
        y1="1"
        x2="100"
        y2="1"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="100"
        strokeDashoffset="0"
        pathLength="100"
      />
    </svg>
  );
}

/**
 * Animated horizontal bar fill (0 -> target%) driven by GSAP scaleX + ScrollTrigger.
 */
export function AnimatedProgressBar({
  percent,
  colorClass = "bg-[#90B96D]",
  trackClass = "h-1.5 w-16 overflow-hidden rounded-full bg-muted",
}: {
  percent: number;
  colorClass?: string;
  trackClass?: string;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const clamped = Math.max(0, Math.min(100, percent));

  useEffect(() => {
    const el = barRef.current;
    if (!el || prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { scaleX: 0 },
        {
          scaleX: clamped / 100,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            once: true,
          },
        }
      );
    }, barRef);

    return () => ctx.revert();
  }, [clamped]);

  return (
    <div className={trackClass}>
      <div
        ref={barRef}
        style={{ transform: `scaleX(${clamped / 100})`, transformOrigin: "left center" }}
        className={`h-full w-full rounded-full ${colorClass}`}
      />
    </div>
  );
}

/**
 * DrawSVG-style animated checkmark for verification & submission success states.
 */
export function DrawCheckmark({
  size = 34,
  className = "text-[#90B96D]",
}: {
  size?: number;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || prefersReducedMotion()) return;

    const circle = svg.querySelector<SVGCircleElement>(".draw-circle");
    const check = svg.querySelector<SVGPathElement>(".draw-check");

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      if (circle) {
        tl.fromTo(
          circle,
          { strokeDashoffset: 100, scale: 0.88, transformOrigin: "center" },
          { strokeDashoffset: 0, scale: 1, duration: 0.55, ease: "power3.out" }
        );
      }
      if (check) {
        tl.fromTo(
          check,
          { strokeDashoffset: 100 },
          { strokeDashoffset: 0, duration: 0.42, ease: "power2.out" },
          "-=0.22"
        );
      }
    }, svgRef);

    return () => ctx.revert();
  }, []);

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        className="draw-circle"
        cx="18"
        cy="18"
        r="15"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="100"
        strokeDashoffset="0"
        pathLength="100"
      />
      <path
        className="draw-check"
        d="M11.5 18.5L16 23L25 13.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="100"
        strokeDashoffset="0"
        pathLength="100"
      />
    </svg>
  );
}

/**
 * Staggers children entering the viewport using ScrollTrigger.batch.
 */
export function BatchStaggerGrid({
  children,
  className = "",
  itemSelector = ".batch-item",
}: {
  children: ReactNode;
  className?: string;
  itemSelector?: string;
}) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const items = grid.querySelectorAll(itemSelector);
    if (items.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.set(items, { y: 20, opacity: 0 });
      ScrollTrigger.batch(items, {
        start: "top 92%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power3.out",
            stagger: 0.06,
            clearProps: "transform",
          }),
      });
    }, gridRef);

    return () => ctx.revert();
  }, [itemSelector]);

  return (
    <div ref={gridRef} className={className}>
      {children}
    </div>
  );
}

/**
 * Imperative micro-animation helpers for forms & table row actions.
 */
export function shakeElement(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { x: -6 },
    { x: 0, duration: 0.35, ease: "elastic.out(1.2, 0.3)" }
  );
}

export function flashElement(el: HTMLElement | null, color = "rgba(22, 184, 141, 0.16)") {
  if (!el || prefersReducedMotion()) return;
  gsap.fromTo(
    el,
    { backgroundColor: color },
    { backgroundColor: "transparent", duration: 0.85, ease: "power2.out" }
  );
}
