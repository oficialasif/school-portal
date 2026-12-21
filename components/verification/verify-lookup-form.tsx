"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

export function VerifyLookupForm({ initialCode = "" }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    router.push(`/verify/${encodeURIComponent(clean)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center"
    >
      <input
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="DOC-2026-XXXXXXXX"
        className="h-11 flex-1 rounded-xl border border-border bg-background px-4 font-mono text-[14px] uppercase text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
      />
      <button
        type="submit"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#16B88D] px-6 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#12a17b]"
      >
        <ShieldCheck className="h-4 w-4" />
        Verify Document
      </button>
    </form>
  );
}
