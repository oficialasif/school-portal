"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonFeedbackState = "idle" | "loading" | "added" | "error";

const CONFETTI_PARTICLES = [
  { x: -38, y: -28, rotate: -35, color: "#10B981", size: 6, shape: "circle" },
  { x: -24, y: -38, rotate: 20, color: "#90B96D", size: 5, shape: "rect" },
  { x: -6, y: -42, rotate: -15, color: "#F59E0B", size: 5, shape: "circle" },
  { x: 14, y: -40, rotate: 45, color: "#3B82F6", size: 6, shape: "rect" },
  { x: 32, y: -30, rotate: -50, color: "#EC4899", size: 5, shape: "circle" },
  { x: 42, y: -12, rotate: 30, color: "#10B981", size: 6, shape: "rect" },
  { x: -44, y: -8, rotate: 60, color: "#F59E0B", size: 5, shape: "rect" },
  { x: 36, y: 18, rotate: -25, color: "#8B5CF6", size: 5, shape: "circle" },
  { x: -34, y: 20, rotate: 40, color: "#3B82F6", size: 5, shape: "circle" },
  { x: 0, y: 28, rotate: 15, color: "#90B96D", size: 5, shape: "rect" },
] as const;

interface FeedbackButtonProps {
  type?: "button" | "submit" | "reset";
  state?: ButtonFeedbackState;
  idleLabel: ReactNode;
  loadingLabel?: ReactNode;
  addedLabel?: ReactNode;
  errorLabel?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  variant?: "primary" | "outline" | "subtle";
  size?: "sm" | "md" | "lg";
  className?: string;
  celebrate?: boolean;
}

export function FeedbackButton({
  type = "button",
  state = "idle",
  idleLabel,
  loadingLabel = "Adding...",
  addedLabel = "Added",
  errorLabel = "Retry",
  icon,
  disabled,
  onClick,
  variant = "primary",
  size = "md",
  className,
  celebrate = true,
}: FeedbackButtonProps) {
  const isBusy = state === "loading";
  const isAdded = state === "added";
  const isError = state === "error";

  const sizeClass =
    size === "sm"
      ? "h-8 px-3 text-[12px] gap-1.5 rounded-lg"
      : size === "lg"
      ? "h-10 px-5 text-[13.5px] gap-2 rounded-xl"
      : "h-9 px-3.5 text-[13px] gap-1.5 rounded-lg";

  const variantClass = isAdded
    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/25 hover:bg-emerald-600"
    : isError
    ? "bg-destructive/10 text-destructive border-destructive/30 hover:bg-destructive/15"
    : variant === "primary"
    ? "bg-primary text-primary-foreground border-transparent hover:bg-primary/90 shadow-sm shadow-primary/15"
    : variant === "outline"
    ? "bg-background text-foreground border-border hover:bg-muted"
    : "bg-brand-soft/70 text-foreground border-primary/20 hover:bg-brand-soft";

  return (
    <span className="relative inline-flex shrink-0 items-center justify-center">
      {/* Celebration burst particles */}
      <AnimatePresence>
        {isAdded && celebrate && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible z-20"
          >
            {CONFETTI_PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{
                  opacity: [1, 1, 0],
                  x: p.x,
                  y: p.y,
                  scale: [0.5, 1.15, 0.7],
                  rotate: p.rotate,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{
                  position: "absolute",
                  width: p.size,
                  height: p.shape === "rect" ? p.size * 0.6 : p.size,
                  borderRadius: p.shape === "circle" ? "9999px" : "2px",
                  backgroundColor: p.color,
                }}
              />
            ))}
          </span>
        )}
      </AnimatePresence>

      <motion.button
        type={type}
        disabled={disabled || isBusy}
        onClick={onClick}
        whileHover={disabled || isBusy ? undefined : { scale: 1.02 }}
        whileTap={disabled || isBusy ? undefined : { scale: 0.95 }}
        animate={
          isError
            ? { x: [0, -5, 5, -3, 3, 0] }
            : isAdded
            ? { scale: [1, 1.07, 1] }
            : { x: 0, scale: 1 }
        }
        transition={{
          duration: isError ? 0.32 : 0.28,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden border font-medium whitespace-nowrap transition-colors duration-200 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          sizeClass,
          variantClass,
          className
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isBusy && (
            <motion.span
              key="loading"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center gap-1.5"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{loadingLabel}</span>
            </motion.span>
          )}

          {isAdded && (
            <motion.span
              key="added"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.75]" />
              <span>{addedLabel}</span>
            </motion.span>
          )}

          {isError && (
            <motion.span
              key="error"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center gap-1.5"
            >
              <span>{errorLabel}</span>
            </motion.span>
          )}

          {state === "idle" && (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center gap-1.5"
            >
              {icon}
              <span>{idleLabel}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </span>
  );
}
