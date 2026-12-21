"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { MagneticWrap } from "@/components/shared/gsap-effects";

interface DirectoryFiltersProps {
  districts: string[];
  initialQ: string;
  initialDistrict: string;
  initialType: string;
  initialLevel: string;
  initialVerified: boolean;
}

export function DirectoryFilters({
  districts,
  initialQ,
  initialDistrict,
  initialType,
  initialLevel,
  initialVerified,
}: DirectoryFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const [q, setQ] = useState(initialQ);
  const [district, setDistrict] = useState(initialDistrict);
  const [type, setType] = useState(initialType);
  const [level, setLevel] = useState(initialLevel);
  const [verified, setVerified] = useState(initialVerified);

  const pushFilters = (next?: {
    q?: string;
    district?: string;
    type?: string;
    level?: string;
    verified?: boolean;
  }) => {
    const params = new URLSearchParams(searchParams.toString());
    const nq = (next?.q ?? q).trim();
    const nd = next?.district ?? district;
    const nt = next?.type ?? type;
    const nl = next?.level ?? level;
    const nv = next?.verified ?? verified;

    if (nq) params.set("q", nq);
    else params.delete("q");

    if (nd && nd !== "ALL") params.set("district", nd);
    else params.delete("district");

    if (nt && nt !== "ALL") params.set("type", nt);
    else params.delete("type");

    if (nl && nl !== "ALL") params.set("level", nl);
    else params.delete("level");

    if (nv) params.set("verified", "1");
    else params.delete("verified");

    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `/schools?${qs}` : "/schools");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushFilters();
  };

  const handleReset = () => {
    setQ("");
    setDistrict("ALL");
    setType("ALL");
    setLevel("ALL");
    setVerified(false);
    router.push("/schools");
  };

  const hasFilters =
    Boolean(q.trim()) ||
    district !== "ALL" ||
    type !== "ALL" ||
    level !== "ALL" ||
    verified;

  const selectClass =
    "h-10 rounded-xl border border-border bg-background px-3 text-[13px] font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-border bg-card p-5 shadow-[0_12px_32px_-22px_rgba(18,21,24,0.16)]"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.8}
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("dirSearchPlaceholder")}
            className="h-10 w-full rounded-xl border border-border bg-background pl-10 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </div>

        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            pushFilters({ district: e.target.value });
          }}
          aria-label={t("dirDistrict")}
          className={`${selectClass} md:col-span-2`}
        >
          <option value="ALL">{t("dirAllDistricts")}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            pushFilters({ type: e.target.value });
          }}
          aria-label={t("dirType")}
          className={`${selectClass} md:col-span-2`}
        >
          <option value="ALL">{t("dirAllTypes")}</option>
          <option value="SCHOOL">{t("dirTypeSchool")}</option>
          <option value="COLLEGE">{t("dirTypeCollege")}</option>
          <option value="SCHOOL_AND_COLLEGE">{t("dirTypeBoth")}</option>
        </select>

        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            pushFilters({ level: e.target.value });
          }}
          aria-label={t("dirLevel")}
          className={`${selectClass} md:col-span-2`}
        >
          <option value="ALL">{t("dirAllLevels")}</option>
          <option value="PRIMARY">{t("dirLevelPrimary")}</option>
          <option value="SECONDARY">{t("dirLevelSecondary")}</option>
          <option value="HIGHER_SECONDARY">{t("dirLevelHigher")}</option>
        </select>

        <MagneticWrap strength={0.16} className="w-full md:col-span-1">
          <button
            type="submit"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B35] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#e55a27]"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={2} />
            <span className="md:hidden">{t("dirApplyFilters")}</span>
          </button>
        </MagneticWrap>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => {
              setVerified(e.target.checked);
              pushFilters({ verified: e.target.checked });
            }}
            className="h-4 w-4 rounded border-border accent-[#16B88D]"
          />
          {t("dirVerifiedOnly")}
        </label>

        {hasFilters && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF6B35] hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            {t("dirReset")}
          </button>
        )}
      </div>
    </form>
  );
}
