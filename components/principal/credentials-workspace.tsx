"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  issueCredentialAction,
  resetUserPasswordAction,
  toggleUserActiveAction,
} from "@/modules/people/credentials";
import {
  evaluatePasswordStrength,
  PASSWORD_MAX_LENGTH,
} from "@/lib/validation/password";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export function CredentialsWorkspace({ users }: { users: UserRow[] }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"TEACHER" | "ACCOUNTANT" | "STUDENT" | "GUARDIAN">("GUARDIAN");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const strength = evaluatePasswordStrength(password);
  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await issueCredentialAction({ name, email, password, role });
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: "err", text: res.error ?? "Failed to issue credential" });
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setMsg({ type: "ok", text: "Account created with salted password hash" });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-[14px] font-medium text-foreground">Issue sign-in account</h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            required
            className={inputClass}
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            required
            className={inputClass}
          />
          <div className="flex flex-col gap-1">
            <input
              type="text"
              value={password}
              maxLength={PASSWORD_MAX_LENGTH}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars (e.g. School#26)"
              required
              className={`${inputClass} font-mono`}
            />
            {password.length > 0 && (
              <span className="font-mono text-[11px] text-muted-foreground">
                Strength: {strength.label}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
              className={`${inputClass} flex-1`}
            >
              <option value="GUARDIAN">Guardian</option>
              <option value="STUDENT">Student</option>
              <option value="TEACHER">Teacher</option>
              <option value="ACCOUNTANT">Accountant</option>
            </select>
            <Button type="submit" disabled={busy} className="h-9 shrink-0">
              {busy && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Create
            </Button>
          </div>
        </form>

        {msg && (
          <div
            className={`rounded-lg border px-3.5 py-2 text-[13px] ${
              msg.type === "ok"
                ? "border-primary/25 bg-brand-soft/60 text-foreground"
                : "border-destructive/25 bg-destructive/5 text-destructive"
            }`}
          >
            {msg.text}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Issued accounts</h2>
          <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
            {users.length}
          </span>
        </div>

        {users.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">
            No login accounts issued yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[12px] text-muted-foreground">
                  <th className="px-5 py-2.5 font-normal">Name</th>
                  <th className="px-5 py-2.5 font-normal">Email</th>
                  <th className="px-5 py-2.5 font-normal">Role</th>
                  <th className="px-5 py-2.5 font-normal">Status</th>
                  <th className="px-5 py-2.5 text-right font-normal">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-foreground">{u.name}</td>
                    <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">{u.email}</td>
                    <td className="px-5 py-3 font-mono text-[11px] text-muted-foreground">{u.role}</td>
                    <td className="px-5 py-3">
                      <StatusBadge label={u.isActive ? "Active" : "Draft"} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            const nextPwd = window.prompt("New password (min 8 chars, include number/symbol):");
                            if (!nextPwd) return;
                            const res = await resetUserPasswordAction({ userId: u.id, newPassword: nextPwd });
                            setMsg(
                              res.ok
                                ? { type: "ok", text: "Password reset & active sessions revoked" }
                                : { type: "err", text: res.error ?? "Reset failed" }
                            );
                          }}
                        >
                          Reset password
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            toggleUserActiveAction({ userId: u.id, isActive: !u.isActive })
                          }
                        >
                          {u.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
