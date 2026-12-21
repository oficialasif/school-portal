const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

/**
 * Ensures a color value is strictly a 6-digit hex color before placing it into inline CSS variables.
 */
export function sanitizeHexColor(value: string, fallback: string): string {
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

/**
 * Allows only safe relative app paths (starts with single `/`, no backslash, no control chars).
 * Blocks `javascript:`, `data:`, protocol-relative `//evil.com`, and external redirects.
 */
export function sanitizeInternalHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.includes("\\")) return null;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (trimmed.length > 240) return null;
  return trimmed;
}

/**
 * Neutralizes CSV/spreadsheet formula injection characters when exporting or storing cell text.
 */
export function escapeCsvCell(value: string): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
