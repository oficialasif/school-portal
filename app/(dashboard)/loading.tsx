export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading section">
      {/* Page Header Skeleton */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-lg bg-muted" />
          <div className="h-4 w-80 max-w-[75vw] rounded-md bg-muted/70" />
        </div>
        <div className="h-7 w-28 rounded-full bg-muted/70" />
      </div>

      {/* Stat Cards Skeleton */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-xl border border-border bg-card p-4 space-y-2.5"
          >
            <div className="h-3 w-20 rounded bg-muted/70" />
            <div className="h-7 w-16 rounded-md bg-muted" />
            <div className="h-3 w-24 rounded bg-muted/50" />
          </div>
        ))}
      </div>

      {/* Main Content Card Skeleton */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-5 w-44 rounded-md bg-muted" />
          <div className="flex gap-2">
            <div className="h-9 w-40 rounded-lg bg-muted/70" />
            <div className="h-9 w-28 rounded-lg bg-muted/70" />
          </div>
        </div>
        <div className="space-y-2.5 pt-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-4 rounded-xl border border-border/50 bg-background/60 px-4 py-3.5"
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="h-4 w-24 rounded bg-muted" />
                <div className="h-4 w-48 max-w-[40vw] rounded bg-muted/70" />
              </div>
              <div className="h-6 w-16 rounded-full bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
