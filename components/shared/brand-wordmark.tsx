import { cn } from "@/lib/utils";

export function BrandWordmark({
  siteName,
  className,
}: {
  siteName: string;
  className?: string;
}) {
  const words = siteName.trim().split(/\s+/);
  const firstWord = words[0] ?? "SCHOOL";
  const restWords = words.slice(1).join(" ");

  return (
    <span
      className={cn(
        "inline-flex items-center text-[20px] font-extrabold uppercase leading-none tracking-[-0.03em]",
        className
      )}
    >
      <span className="text-primary">{firstWord}</span>
      {restWords && <span className="text-foreground">{restWords}</span>}
      <span className="ml-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-primary" />
    </span>
  );
}
