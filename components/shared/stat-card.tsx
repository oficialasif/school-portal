import { OdometerNumber } from "@/components/shared/odometer-number";

export function StatCard({
  label,
  value,
  meta,
}: {
  label: string;
  value: string;
  meta?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-5 py-4">
      <div className="text-[13px] font-semibold text-muted-foreground">{label}</div>
      <div className="mt-1.5 font-sans text-[28px] font-extrabold leading-none tracking-[-0.03em] text-foreground tabular-nums">
        <OdometerNumber value={value} />
      </div>
      {meta && (
        <div className="mt-2 font-mono text-[12px] font-medium text-muted-foreground">{meta}</div>
      )}
    </div>
  );
}
