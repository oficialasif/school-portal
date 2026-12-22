import { cn } from "@/lib/utils";

type Tone = "positive" | "warning" | "negative" | "neutral";

const TONE_CLASSES: Record<Tone, string> = {
  positive: "bg-brand-soft text-brand-deep border-brand-primary/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20",
  warning: "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20",
  negative: "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/20",
  neutral: "bg-muted text-muted-foreground border-border",
};

const LABEL_TONE: Record<string, Tone> = {
  Active: "positive",
  Paid: "positive",
  Approved: "positive",
  Present: "positive",
  Published: "positive",
  Partial: "warning",
  Pending: "warning",
  Submitted: "warning",
  Late: "warning",
  Excused: "neutral",
  Draft: "neutral",
  Due: "negative",
  Absent: "negative",
  Rejected: "negative",
};

export function StatusBadge({ label }: { label: string }) {
  const tone = LABEL_TONE[label] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-0.5 font-mono text-[12px] font-semibold leading-4",
        TONE_CLASSES[tone]
      )}
    >
      {label}
    </span>
  );
}
