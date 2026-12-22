import { cn } from "@/lib/utils";

/**
 * Shared creative geometric emblem for School Portal:
 * Portal Arch + Graduation Cap + Open Book doorway.
 * Used identically across navbar, footer, dashboard, and favicon.
 */
export function SchoolPortalMark({
  className,
  size = 34,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect width="64" height="64" rx="16" fill="#214A1E" />
      <path
        d="M14 50V30C14 20.059 22.059 12 32 12C41.941 12 50 20.059 50 30V50H14Z"
        fill="#335C30"
      />
      <path d="M32 16L17 24L32 32L47 24L32 16Z" fill="#E8EFE4" />
      <path
        d="M22 31.5V46C22 46.552 22.448 47 23 47H30.5V35.5L22 31.5Z"
        fill="#90B96D"
      />
      <path
        d="M42 31.5V46C42 46.552 41.552 47 41 47H33.5V35.5L42 31.5Z"
        fill="#E8EFE4"
      />
      <path
        d="M45 25.2V36.5"
        stroke="#B6CBA5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="45" cy="38.2" r="2.2" fill="#90B96D" />
    </svg>
  );
}

/**
 * Full creative SVG + wordmark logo for School Portal.
 * Renders crisp, high-contrast forest green typography everywhere.
 */
export function BrandWordmark({
  siteName,
  className,
  iconSize = 34,
  hideText = false,
  variant = "default",
}: {
  siteName: string;
  className?: string;
  iconSize?: number;
  hideText?: boolean;
  variant?: "default" | "light";
}) {
  const words = (siteName || "School Portal").trim().split(/\s+/);
  const firstWord = words[0] ?? "SCHOOL";
  const restWords = words.slice(1).join(" ");
  const isLight = variant === "light";

  return (
    <span
      className={cn(
        "group inline-flex items-center gap-2.5 select-none",
        className
      )}
    >
      <SchoolPortalMark
        size={iconSize}
        className="transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
      />
      {!hideText && (
        <span className="inline-flex flex-col leading-none">
          <span className="inline-flex items-baseline gap-1 text-[15px] font-black uppercase tracking-[-0.04em] sm:text-[18px]">
            <span
              className={cn(
                "transition-colors duration-300",
                isLight ? "text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]" : "text-[#214A1E] dark:text-[#E8EFE4]"
              )}
            >
              {firstWord}
            </span>
            {restWords && (
              <span
                className={cn(
                  "font-semibold transition-colors duration-300",
                  isLight ? "text-[#C9E2B3] drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]" : "text-[#335C30] dark:text-[#90B96D]"
                )}
              >
                {restWords}
              </span>
            )}
            <span className="ml-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#90B96D]" />
          </span>
        </span>
      )}
    </span>
  );
}
