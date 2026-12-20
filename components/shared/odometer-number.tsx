"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

/**
 * Smoothly animates numeric values (e.g. "128", "৳2,400", "94.5%", "6+")
 * with an odometer-style rolling count-up when entering the viewport.
 */
export function OdometerNumber({
  value,
  durationMs = 850,
  className = "",
}: {
  value: string;
  durationMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!inView) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    // Match optional prefix, numeric body (with commas/decimals), and suffix
    const match = value.match(/^([^0-9-]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const hasComma = numStr.includes(",");
    const decimalPart = numStr.split(".")[1];
    const decimals = decimalPart ? decimalPart.length : 0;
    const target = Number(numStr.replaceAll(",", ""));

    if (!Number.isFinite(target) || target === 0) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = target * eased;

      let formatted = current.toFixed(decimals);
      if (hasComma) {
        const [intPart, fracPart] = formatted.split(".");
        const withCommas = Number(intPart).toLocaleString("en-US");
        formatted = fracPart ? `${withCommas}.${fracPart}` : withCommas;
      }

      setDisplay(`${prefix}${formatted}${suffix}`);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display}
    </span>
  );
}
