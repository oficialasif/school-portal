export const DEFAULT_SCHOOL_TIMEZONE = "Asia/Dhaka";

/**
 * Returns today's calendar date (YYYY-MM-DD) in the school's local timezone
 * instead of UTC so dates do not drift between 00:00 and 06:00 Asia/Dhaka.
 */
export function getSchoolTodayDate(timeZone: string = DEFAULT_SCHOOL_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

/**
 * Formats a Date object as YYYY-MM-DD in the school's local timezone.
 */
export function formatDateInSchoolTz(
  date: Date,
  timeZone: string = DEFAULT_SCHOOL_TIMEZONE
): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
