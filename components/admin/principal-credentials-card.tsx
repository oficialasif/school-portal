"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Check,
  Copy,
  KeyRound,
  Loader2,
  MapPin,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { toast } from "@/components/shared/toast-provider";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  deletePrincipalAction,
  deleteSchoolAction,
  issuePrincipalCredentialAction,
} from "@/modules/platform/actions";
import { PASSWORD_MAX_LENGTH } from "@/lib/validation/password";

interface PrincipalRow {
  id: string;
  schoolId: string | null;
  name: string;
  email: string;
  schoolName: string;
  eiin: string;
  location: string;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export function PrincipalCredentialsCard({
  principals,
}: {
  principals: PrincipalRow[];
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [schoolName, setSchoolName] = useState("");
  const [eiin, setEiin] = useState("");
  const [location, setLocation] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [oneTimePassword, setOneTimePassword] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [issued, setIssued] = useState<{
    schoolName: string;
    eiin: string;
    location: string;
    email: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const filteredPrincipals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return principals;
    return principals.filter(
      (p) =>
        p.schoolName.toLowerCase().includes(q) ||
        p.eiin.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
    );
  }, [principals, searchQuery]);

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    setIssued(null);

    const res = await issuePrincipalCredentialAction({
      schoolName,
      eiin,
      location,
      name,
      email,
      oneTimePassword: oneTimePassword || undefined,
    });

    setBusy(false);
    if (!res.ok || !res.oneTimePassword || !res.email) {
      const msg = res.error ?? "Failed to generate Principal credential";
      setError(msg);
      toast.error(msg);
      return;
    }

    toast.success(`Principal credential generated for ${res.schoolName ?? schoolName}`);

    setIssued({
      schoolName: res.schoolName ?? schoolName,
      eiin: res.eiin ?? eiin,
      location: res.location ?? location,
      email: res.email,
      password: res.oneTimePassword,
    });
    setSchoolName("");
    setEiin("");
    setLocation("");
    setName("");
    setEmail("");
    setOneTimePassword("");
    setCopied(false);
    router.refresh();
  };

  const handleDeletePrincipal = async (row: PrincipalRow) => {
    const confirmed = window.confirm(
      `Permanently delete Principal "${row.name}" (${row.email}) from the database? After deleting, you can issue a new Principal for ${row.schoolName}.`
    );
    if (!confirmed) return;

    setDeletingId(row.id);
    setError(null);
    setNotice(null);
    const res = await deletePrincipalAction(row.id);
    setDeletingId(null);

    if (!res.ok) {
      const msg = res.error ?? "Failed to delete Principal";
      setError(msg);
      toast.error(msg);
      return;
    }
    const msg = `Principal ${row.email} permanently deleted from database.`;
    setNotice(msg);
    toast.success(msg);
    router.refresh();
  };

  const handleDeleteSchool = async (row: PrincipalRow) => {
    if (!row.schoolId) return;
    const confirmed = window.confirm(
      `Permanently delete ENTIRE school "${row.schoolName}" (EIIN: ${row.eiin}) and all its users/records from the database? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(row.schoolId);
    setError(null);
    setNotice(null);
    const res = await deleteSchoolAction(row.schoolId);
    setDeletingId(null);

    if (!res.ok) {
      const msg = res.error ?? "Failed to delete school";
      setError(msg);
      toast.error(msg);
      return;
    }
    const msg = `School ${row.schoolName} permanently deleted from database.`;
    setNotice(msg);
    toast.success(msg);
    router.refresh();
  };

  const handleCopy = async () => {
    if (!issued) return;
    await navigator.clipboard.writeText(
      [
        `School: ${issued.schoolName}`,
        `EIIN: ${issued.eiin}`,
        `Location: ${issued.location}`,
        `Email: ${issued.email}`,
        `One-time Password: ${issued.password}`,
      ].join("\n")
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <div>
          <h2 className="text-[14px] font-semibold text-foreground">
            {t("schoolOnboardingTitle")}
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Strictly one Principal per school. Delete the existing Principal before adding a new one.
          </p>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {principals.length} issued
        </span>
      </div>

      <div className="space-y-5 p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="schoolName" className="text-[11px] font-medium text-muted-foreground">
                {t("schoolName")}
              </label>
              <input
                id="schoolName"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Dhaka Model High School"
                required
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="eiin" className="text-[11px] font-medium text-muted-foreground">
                {t("eiinNumber")}
              </label>
              <input
                id="eiin"
                value={eiin}
                onChange={(e) => setEiin(e.target.value)}
                placeholder="e.g. 108245"
                required
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="location" className="text-[11px] font-medium text-muted-foreground">
                {t("locationLabel")}
              </label>
              <input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Mirpur, Dhaka"
                required
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="principalName" className="text-[11px] font-medium text-muted-foreground">
                Principal name
              </label>
              <input
                id="principalName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                required
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="principalEmail" className="text-[11px] font-medium text-muted-foreground">
                Principal email
              </label>
              <input
                id="principalEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="principal@school.edu"
                required
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="oneTimePassword" className="text-[11px] font-medium text-muted-foreground">
                One-time password (optional)
              </label>
              <input
                id="oneTimePassword"
                type="text"
                value={oneTimePassword}
                maxLength={PASSWORD_MAX_LENGTH}
                onChange={(e) => setOneTimePassword(e.target.value)}
                placeholder="Auto-generated if blank"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="flex flex-col justify-end">
              <Button type="submit" disabled={busy} className="h-9 w-full">
                {busy ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
                )}
                {t("generatePrincipal")}
              </Button>
            </div>
          </div>
        </form>

        {error && (
          <div className="rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-2 text-[13px] text-destructive">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg border border-primary/25 bg-accent/60 px-3.5 py-2 text-[13px] text-foreground">
            {notice}
          </div>
        )}

        {issued && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent/70 px-4 py-3">
            <div className="space-y-1 text-[13px]">
              <div className="font-semibold text-foreground">
                One-time credential generated (shown once — copy now)
              </div>
              <div className="text-[12px] text-muted-foreground">
                <span className="font-medium text-foreground">{issued.schoolName}</span> · EIIN{" "}
                <span className="font-mono text-foreground">{issued.eiin}</span> · {issued.location}
              </div>
              <div className="font-mono text-[12px] text-foreground">
                Email: <span className="select-all">{issued.email}</span> · Password:{" "}
                <span className="select-all font-semibold">{issued.password}</span>
              </div>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
              {copied ? (
                <>
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </Button>
          </div>
        )}

        <div className="space-y-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[13px] font-semibold text-foreground">
              {t("directoryTitle")}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchDirectory")}
                className="h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
          </div>

          {filteredPrincipals.length === 0 ? (
            <div className="rounded-lg border border-border bg-background px-4 py-6 text-center text-[13px] text-muted-foreground">
              {principals.length === 0
                ? "No Principal credentials issued yet. Register a school above."
                : "No schools match your search."}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[12px] text-muted-foreground">
                    <th className="px-4 py-2 font-normal">School &amp; EIIN</th>
                    <th className="px-4 py-2 font-normal">Location</th>
                    <th className="px-4 py-2 font-normal">Principal</th>
                    <th className="px-4 py-2 font-normal">Password state</th>
                    <th className="px-4 py-2 text-right font-normal">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <AnimatePresence initial={false}>
                  {filteredPrincipals.map((p) => (
                    <motion.tr
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -24, height: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                          <span>{p.schoolName}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          EIIN: {p.eiin}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {p.location}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-foreground">{p.name}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{p.email}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          label={p.mustChangePassword ? "One-time pending" : "Updated by Principal"}
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={deletingId === p.id}
                            onClick={() => handleDeletePrincipal(p)}
                            className="h-8 text-[12px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            {deletingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <>
                                <Trash2 className="mr-1 h-3.5 w-3.5" />
                                Principal
                              </>
                            )}
                          </Button>
                          {p.schoolId && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={deletingId === p.schoolId}
                              onClick={() => handleDeleteSchool(p)}
                              className="h-8 text-[12px] text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              {deletingId === p.schoolId ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                                  School
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
