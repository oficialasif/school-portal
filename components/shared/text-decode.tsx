"use client";

import { useEffect, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#";

/**
 * Crisp character-scramble text decode animation on mount.
 * Respects prefers-reduced-motion and avoids layout jitter.
 */
export function TextDecode({
  text,
  durationMs = 700,
  className = "",
}: {
  text: string;
  durationMs?: number;
  className?: string;
}) {
  const [output, setOutput] = useState(text);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setOutput(text);
      return;
    }

    const totalFrames = Math.max(10, Math.round(durationMs / 32));
    let frame = 0;

    const timer = window.setInterval(() => {
      frame += 1;
      const revealCount = Math.floor((frame / totalFrames) * text.length);

      let next = "";
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === " " || ch === "—" || ch === "-" || i < revealCount) {
          next += ch;
        } else {
          next += CHARS[(frame * 7 + i * 13) % CHARS.length];
        }
      }

      setOutput(next);
      if (frame >= totalFrames) {
        setOutput(text);
        window.clearInterval(timer);
      }
    }, 32);

    return () => window.clearInterval(timer);
  }, [text, durationMs]);

  return <span className={className}>{output}</span>;
}
