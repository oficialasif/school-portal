"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { completeFirstLoginPasswordChangeAction } from "@/modules/auth/actions";
import {
  evaluatePasswordStrength,
  PASSWORD_MAX_LENGTH,
} from "@/lib/validation/password";

export function ForcePasswordChangeModal({
  userEmail,
  userRole,
}: {
  userEmail: string;
  userRole: string;
}) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const res = await completeFirstLoginPasswordChangeAction({
      newPassword,
      confirmPassword,
    });

    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Failed to update password");
      return;
    }

    router.refresh();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="force-pwd-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-background/85 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
            <ShieldAlert className="h-5 w-5" strokeWidth={1.5} />
          </div>
          <div>
            <h2
              id="force-pwd-title"
              className="text-[18px] font-medium tracking-tight text-foreground"
            >
              One-time password detected
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              {userRole === "PRINCIPAL"
                ? "এটি Admin-এর দেওয়া one-time password। আপনার স্কুলের ডেটা সুরক্ষিত রাখতে এখনই নতুন পাসওয়ার্ড সেট করুন—না হলে আপনার অ্যাকাউন্টের অ্যাক্সেস সুরক্ষিত থাকবে না।"
                : "এটি একটি temporary one-time password। ড্যাশবোর্ডে প্রবেশ করার আগে আপনার নিজের নতুন পাসওয়ার্ড সেট করুন।"}
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-muted/60 px-3 py-2 font-mono text-[12px] text-muted-foreground">
          {userEmail}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-password" className="text-[13px] font-medium text-foreground">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 8 chars, letters + number/symbol"
              required
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
            {newPassword.length > 0 && (
              <span className="font-mono text-[11px] text-muted-foreground">
                Strength: {strength.label}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password" className="text-[13px] font-medium text-foreground">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              required
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-[14px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-[13px] text-destructive"
            >
              {error}
            </div>
          )}

          <Button type="submit" disabled={busy} className="h-10 w-full font-medium">
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="mr-2 h-4 w-4" strokeWidth={1.5} />
            )}
            Set new password & continue
          </Button>
        </form>
      </div>
    </div>
  );
}
