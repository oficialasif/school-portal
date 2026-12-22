"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  updateSiteThemesAction,
  type SiteThemesInput,
} from "@/modules/platform/actions";
import {
  getPresetById,
  PORTAL_THEME_KEYS,
  THEME_PRESETS,
  type PortalThemeKey,
} from "@/lib/theme/presets";
import { cn } from "@/lib/utils";

const PORTAL_LABELS: Record<PortalThemeKey, string> = {
  admin: "Admin Panel",
  principal: "Principal Portal",
  teacher: "Teacher Portal",
  accountant: "Accountant Portal",
  student: "Student Portal",
  guardian: "Guardian Portal",
};

export function ThemeSettingsForm({ initial }: { initial: SiteThemesInput }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [form, setForm] = useState<SiteThemesInput>({
    ...initial,
    portalThemes: initial.portalThemes ?? {},
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const applyGlobalPreset = (presetId: string) => {
    const preset = getPresetById(presetId);
    if (!preset) return;
    setMessage(null);
    setForm((prev) => ({
      ...prev,
      brandSoft: preset.brandSoft,
      brandBright: preset.brandBright,
      brandPrimary: preset.brandPrimary,
      brandDeep: preset.brandDeep,
    }));
  };

  const updateColor = (
    key: "brandSoft" | "brandBright" | "brandPrimary" | "brandDeep",
    value: string
  ) => {
    setMessage(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const setPortalTheme = (portal: PortalThemeKey, presetId: string) => {
    setMessage(null);
    setForm((prev) => {
      const next = { ...(prev.portalThemes ?? {}) };
      if (!presetId) {
        delete next[portal];
      } else {
        next[portal] = presetId;
      }
      return { ...prev, portalThemes: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await updateSiteThemesAction(form);
    setSaving(false);
    if (!res.ok) {
      const text = res.error ?? "Failed to save themes";
      setMessage({ type: "err", text });
      toast.error(text);
      return;
    }
    const text = "Themes saved & applied live";
    setMessage({ type: "ok", text });
    toast.success(text);
    router.refresh();
  };

  const colorFields: {
    key: "brandSoft" | "brandBright" | "brandPrimary" | "brandDeep";
    label: string;
  }[] = [
    { key: "brandSoft", label: t("softSurface") },
    { key: "brandBright", label: t("brightAccent") },
    { key: "brandPrimary", label: t("primaryColor") },
    { key: "brandDeep", label: t("deepInk") },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-primary" strokeWidth={1.75} />
          <div>
            <h2 className="text-[16px] font-bold text-foreground">
              {t("globalThemePresets")}
            </h2>
            <p className="text-[13.5px] font-medium text-muted-foreground">
              Pick a preset or fine-tune colors below. Applies site-wide unless a portal has its own override.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_PRESETS.map((preset) => {
            const isSelected =
              form.brandPrimary.toUpperCase() === preset.brandPrimary.toUpperCase() &&
              form.brandSoft.toUpperCase() === preset.brandSoft.toUpperCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyGlobalPreset(preset.id)}
                className={cn(
                  "flex flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-colors",
                  isSelected
                    ? "border-primary bg-accent/60"
                    : "border-border bg-background hover:border-primary/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-foreground">
                    {preset.name}
                  </span>
                  <div className="flex items-center gap-1">
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.brandSoft }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.brandPrimary }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.brandBright }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.brandDeep }}
                    />
                  </div>
                </div>
                <span className="text-[12px] text-muted-foreground">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {colorFields.map((field) => (
            <div key={field.key} className="flex flex-col gap-1.5">
              <label htmlFor={field.key} className="text-[12px] text-muted-foreground">
                {field.label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form[field.key]}
                  onChange={(e) => updateColor(field.key, e.target.value)}
                  className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-0.5"
                />
                <input
                  id={field.key}
                  value={form[field.key]}
                  onChange={(e) => updateColor(field.key, e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 font-mono text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div>
          <h2 className="text-[16px] font-bold text-foreground">
            {t("perPortalThemes")}
          </h2>
          <p className="mt-0.5 text-[13.5px] font-medium text-muted-foreground">
            Assign a distinct theme preset to each portal independently.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PORTAL_THEME_KEYS.map((portal) => {
            const selectedId = form.portalThemes?.[portal] ?? "";
            const previewPreset = getPresetById(selectedId);
            return (
              <div
                key={portal}
                className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`portal-theme-${portal}`}
                    className="text-[13px] font-semibold text-foreground"
                  >
                    {PORTAL_LABELS[portal]}
                  </label>
                  <div className="flex items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{
                        backgroundColor: previewPreset?.brandPrimary ?? form.brandPrimary,
                      }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{
                        backgroundColor: previewPreset?.brandBright ?? form.brandBright,
                      }}
                    />
                  </div>
                </div>
                <select
                  id={`portal-theme-${portal}`}
                  value={selectedId}
                  onChange={(e) => setPortalTheme(portal, e.target.value)}
                  className="h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <option value="">{t("useGlobalTheme")}</option>
                  {THEME_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t("saveThemes")}
        </Button>
        {message && (
          <span
            className={`inline-flex items-center gap-1.5 text-[13px] ${
              message.type === "ok" ? "text-primary" : "text-destructive"
            }`}
          >
            {message.type === "ok" && <Check className="h-4 w-4" strokeWidth={1.5} />}
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}
