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
      <div className="text-[12px] text-muted-foreground">{label}</div>
      <div className="mt-1.5 font-mono text-[26px] font-medium leading-none tracking-tight text-foreground tabular-nums">
        <OdometerNumber value={value} />
      </div>
      {meta && (
        <div className="mt-2 font-mono text-[11px] text-muted-foreground">{meta}</div>
      )}
    </div>
  );
}
