import type { CSSProperties } from "react";

export interface ThemeColors {
  brandSoft: string;
  brandBright: string;
  brandPrimary: string;
  brandDeep: string;
}

export interface ThemePreset extends ThemeColors {
  id: string;
  name: string;
  description: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "coral-emerald",
    name: "Warm Editorial",
    description: "Peach cream, coral orange & emerald",
    brandSoft: "#FFF3EC",
    brandBright: "#16B88D",
    brandPrimary: "#FF6B35",
    brandDeep: "#121518",
  },
  {
    id: "teal-calm",
    name: "Calm Teal",
    description: "Soft mint, aqua & deep slate",
    brandSoft: "#E4F9F5",
    brandBright: "#30E3CA",
    brandPrimary: "#11999E",
    brandDeep: "#40514E",
  },
  {
    id: "royal-amber",
    name: "Royal Indigo",
    description: "Indigo primary with warm amber accent",
    brandSoft: "#EEF2FF",
    brandBright: "#F59E0B",
    brandPrimary: "#4F46E5",
    brandDeep: "#1E1B4B",
  },
  {
    id: "forest-sage",
    name: "Forest Scholar",
    description: "Emerald green & botanical dark ink",
    brandSoft: "#ECFDF5",
    brandBright: "#34D399",
    brandPrimary: "#059669",
    brandDeep: "#064E3B",
  },
  {
    id: "slate-crimson",
    name: "Crimson Academic",
    description: "Crisp rose tint & classic charcoal",
    brandSoft: "#FFF1F2",
    brandBright: "#FB7185",
    brandPrimary: "#E11D48",
    brandDeep: "#18181B",
  },
  {
    id: "ocean-sky",
    name: "Ocean Sky",
    description: "Airy sky blue & deep navy ink",
    brandSoft: "#F0F9FF",
    brandBright: "#38BDF8",
    brandPrimary: "#0284C7",
    brandDeep: "#0F172A",
  },
];

export const PORTAL_THEME_KEYS = [
  "admin",
  "principal",
  "teacher",
  "accountant",
  "student",
  "guardian",
] as const;

export type PortalThemeKey = (typeof PORTAL_THEME_KEYS)[number];
export type PortalThemeMap = Partial<Record<PortalThemeKey, string>>;

export function getPresetById(id: string | null | undefined): ThemePreset | null {
  if (!id) return null;
  return THEME_PRESETS.find((p) => p.id === id) ?? null;
}

export function themeToCssVars(colors: ThemeColors): CSSProperties {
  return {
    "--brand-soft": colors.brandSoft,
    "--brand-bright": colors.brandBright,
    "--brand-primary": colors.brandPrimary,
    "--brand-deep": colors.brandDeep,
    "--primary": colors.brandPrimary,
    "--ring": colors.brandPrimary,
    "--accent": colors.brandSoft,
    "--accent-foreground": colors.brandDeep,
    "--secondary": colors.brandSoft,
    "--secondary-foreground": colors.brandDeep,
    "--sidebar-accent": colors.brandSoft,
    "--sidebar-accent-foreground": colors.brandDeep,
    "--sidebar-primary": colors.brandPrimary,
    "--chart-1": colors.brandPrimary,
    "--chart-2": colors.brandBright,
    "--chart-3": colors.brandDeep,
  } as CSSProperties;
}

export function parsePortalThemes(raw: unknown): PortalThemeMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: PortalThemeMap = {};
  const record = raw as Record<string, unknown>;
  for (const key of PORTAL_THEME_KEYS) {
    const val = record[key];
    if (typeof val === "string" && getPresetById(val)) {
      result[key] = val;
    }
  }
  return result;
}
