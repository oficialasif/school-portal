"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  updateSiteSettingsAction,
  type SiteSettingsInput,
} from "@/modules/platform/actions";

export function PlatformSettingsForm({ initial }: { initial: SiteSettingsInput }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [form, setForm] = useState<SiteSettingsInput>(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const update = <K extends keyof SiteSettingsInput>(
    key: K,
    value: SiteSettingsInput[K]
  ) => {
    setMessage(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await updateSiteSettingsAction(form);
    setSaving(false);
    if (!res.ok) {
      const text = res.error ?? "Failed to save settings";
      setMessage({ type: "err", text });
      toast.error(text);
      return;
    }
    setMessage({ type: "ok", text: "Settings saved" });
    toast.success("Settings saved");
    router.refresh();
  };

  const toggles: {
    key:
      | "maintenanceMode"
      | "allowRegistration"
      | "enableGuardianPortal"
      | "enableStudentPortal"
      | "enableOnlinePayments";
    label: string;
  }[] = [
    { key: "maintenanceMode", label: "Maintenance mode" },
    { key: "allowRegistration", label: "Allow public signup" },
    { key: "enableGuardianPortal", label: "Guardian portal" },
    { key: "enableStudentPortal", label: "Student portal" },
    { key: "enableOnlinePayments", label: "Online payments" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-[14px] font-semibold text-foreground">{t("siteIdentity")}</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="siteName" className="text-[12px] text-muted-foreground">
              {t("siteName")}
            </label>
            <input
              id="siteName"
              value={form.siteName}
              onChange={(e) => update("siteName", e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-3 text-[14px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="appVersion" className="text-[12px] text-muted-foreground">
              {t("appVersion")}
            </label>
            <input
              id="appVersion"
              value={form.appVersion}
              onChange={(e) => update("appVersion", e.target.value)}
              className="h-9 rounded-lg border border-input bg-background px-3 font-mono text-[13px] text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-[14px] font-semibold text-foreground">{t("platformSwitches")}</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {toggles.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5 text-[13px] text-foreground"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={form[item.key]}
                onChange={(e) => update(item.key, e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
            </label>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <label htmlFor="maintenanceMessage" className="text-[12px] text-muted-foreground">
            Maintenance notice
          </label>
          <input
            id="maintenanceMessage"
            value={form.maintenanceMessage ?? ""}
            onChange={(e) => update("maintenanceMessage", e.target.value)}
            placeholder="Scheduled server update in progress"
            className="h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t("saveSettings")}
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
