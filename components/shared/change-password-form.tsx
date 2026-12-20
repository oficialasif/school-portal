"use client";

import { useState } from "react";
import { Check, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import { useLanguage } from "@/lib/i18n/language-context";
import { changeOwnPasswordAction } from "@/modules/auth/actions";
import {
  evaluatePasswordStrength,
  PASSWORD_MAX_LENGTH,
} from "@/lib/validation/password";

export function ChangePasswordForm() {
  const { t } = useLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  const inputClass =
    "h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);

    const res = await changeOwnPasswordAction({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    setBusy(false);
    if (!res.ok) {
      const text = res.error ?? "Failed to update password";
      setMsg({ type: "err", text });
      toast.error(text);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setMsg({ type: "ok", text: "Password updated successfully" });
    toast.success("Password updated successfully");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-md space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="currentPassword" className="text-[13px] font-medium text-foreground">
          {t("currentPassword")}
        </label>
        <input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          maxLength={PASSWORD_MAX_LENGTH}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="newPassword" className="text-[13px] font-medium text-foreground">
          {t("newPassword")}
        </label>
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Min 8 chars, letters + number/symbol"
          required
          className={inputClass}
        />
        {newPassword.length > 0 && (
          <span className="font-mono text-[11px] text-muted-foreground">
            Strength: {strength.label}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirmPassword" className="text-[13px] font-medium text-foreground">
          {t("confirmNewPassword")}
        </label>
        <input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          className={inputClass}
        />
      </div>

      {msg && (
        <div
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] ${
            msg.type === "ok"
              ? "border-primary/25 bg-accent/60 text-foreground"
              : "border-destructive/25 bg-destructive/5 text-destructive"
          }`}
        >
          {msg.type === "ok" && <Check className="h-4 w-4 text-primary" />}
          {msg.text}
        </div>
      )}

      <Button type="submit" disabled={busy} className="h-10 w-full">
        {busy ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <KeyRound className="mr-2 h-4 w-4" strokeWidth={1.75} />
        )}
        {t("updatePassword")}
      </Button>
    </form>
  );
}
