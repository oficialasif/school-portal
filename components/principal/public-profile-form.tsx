"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shared/toast-provider";
import { BANGLADESH_DISTRICTS, BANGLADESH_DIVISIONS } from "@/lib/constants/bangladesh";
import {
  deleteHistoricalResultAction,
  updateSchoolPublicProfileAction,
  upsertHistoricalResultAction,
} from "@/modules/directory/actions";
import type { EducationLevel, InstitutionType } from "@/generated/prisma/enums";

interface SchoolProfileData {
  slug: string;
  name: string;
  eiin: string | null;
  institutionType: InstitutionType;
  levels: EducationLevel[];
  division: string | null;
  district: string | null;
  upazila: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  establishedYear: number | null;
  about: string | null;
  aboutBn: string | null;
  principalName: string | null;
  principalMessage: string | null;
  logoUrl: string | null;
  isPublicListed: boolean;
  isVerified: boolean;
}

interface HistoricalResultRow {
  id: string;
  year: number;
  examLabel: string;
  className: string;
  appearedCount: number;
  passedCount: number;
  topGradeCount: number | null;
  averageGpa: number | null;
  isPublic: boolean;
}

const ALL_LEVELS: { value: EducationLevel; label: string }[] = [
  { value: "PRIMARY", label: "Primary" },
  { value: "SECONDARY", label: "Secondary" },
  { value: "HIGHER_SECONDARY", label: "Higher Secondary" },
];

export function PublicProfileForm({
  school,
  historicalResults,
}: {
  school: SchoolProfileData;
  historicalResults: HistoricalResultRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [resBusy, setResBusy] = useState(false);

  const [institutionType, setInstitutionType] = useState<InstitutionType>(school.institutionType);
  const [levels, setLevels] = useState<EducationLevel[]>(school.levels);
  const [division, setDivision] = useState(school.division ?? "");
  const [district, setDistrict] = useState(school.district ?? "");
  const [upazila, setUpazila] = useState(school.upazila ?? "");
  const [address, setAddress] = useState(school.address ?? "");
  const [phone, setPhone] = useState(school.phone ?? "");
  const [email, setEmail] = useState(school.email ?? "");
  const [website, setWebsite] = useState(school.website ?? "");
  const [establishedYear, setEstablishedYear] = useState(
    school.establishedYear ? String(school.establishedYear) : ""
  );
  const [principalName, setPrincipalName] = useState(school.principalName ?? "");
  const [principalMessage, setPrincipalMessage] = useState(school.principalMessage ?? "");
  const [logoUrl, setLogoUrl] = useState(school.logoUrl ?? "");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [about, setAbout] = useState(school.about ?? "");
  const [aboutBn, setAboutBn] = useState(school.aboutBn ?? "");
  const [isPublicListed, setIsPublicListed] = useState(school.isPublicListed);

  // Historical result form state
  const [rYear, setRYear] = useState(String(new Date().getFullYear() - 1));
  const [rExam, setRExam] = useState("Annual");
  const [rClass, setRClass] = useState("");
  const [rAppeared, setRAppeared] = useState("");
  const [rPassed, setRPassed] = useState("");
  const [rAvgGpa, setRAvgGpa] = useState("");

  const toggleLevel = (lvl: EducationLevel) => {
    setLevels((prev) =>
      prev.includes(lvl) ? prev.filter((item) => item !== lvl) : [...prev, lvl]
    );
  };

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";
  const areaClass =
    "w-full rounded-lg border border-input bg-background p-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (levels.length === 0) {
      toast.error("Select at least one education level");
      return;
    }

    setBusy(true);
    const res = await updateSchoolPublicProfileAction({
      institutionType,
      levels,
      division,
      district,
      upazila,
      address,
      phone,
      email,
      website,
      establishedYear: establishedYear ? Number(establishedYear) : null,
      about,
      aboutBn,
      principalName,
      principalMessage,
      logoUrl,
      isPublicListed,
    });
    setBusy(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to update public profile");
      return;
    }

    toast.success("Public profile saved");
    router.refresh();
  };

  const handleLogoUpload = async (file: File) => {
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        toast.error(data.error ?? "Upload unavailable — paste an image URL link instead.");
        return;
      }
      setLogoUrl(data.url);
      toast.success("Photo uploaded! Click Save Public Profile to apply.");
    } catch {
      toast.error("Upload failed. Paste an image URL link instead.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleAddResult = async (e: React.FormEvent) => {
    e.preventDefault();
    setResBusy(true);
    const res = await upsertHistoricalResultAction({
      year: Number(rYear),
      examLabel: rExam,
      className: rClass,
      appearedCount: Number(rAppeared),
      passedCount: Number(rPassed),
      averageGpa: rAvgGpa ? Number(rAvgGpa) : null,
      isPublic: true,
    });
    setResBusy(false);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to save result summary");
      return;
    }

    toast.success("Historical result summary saved");
    setRAppeared("");
    setRPassed("");
    setRAvgGpa("");
    router.refresh();
  };

  const handleDeleteResult = async (id: string) => {
    const res = await deleteHistoricalResultAction(id);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to delete result");
      return;
    }
    toast.success("Result summary removed");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Main Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-5 rounded-2xl border border-border bg-card p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-[16px] font-semibold text-foreground">
              Public Directory Profile
            </h2>
            <p className="text-[12.5px] text-muted-foreground">
              Only aggregate institutional details appear publicly. Student PII is never shared.
            </p>
          </div>
          {school.isPublicListed && (
            <Link
              href={`/schools/${school.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-[12px] font-semibold text-foreground hover:border-primary/40 hover:text-primary"
            >
              View Public Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border bg-background p-4">
          <div>
            <div className="text-[13.5px] font-semibold text-foreground">
              List institution in public directory
            </div>
            <div className="text-[12px] text-muted-foreground">
              Allows visitors to discover your institution at /schools/{school.slug}.
            </div>
          </div>
          <input
            type="checkbox"
            checked={isPublicListed}
            onChange={(e) => setIsPublicListed(e.target.checked)}
            className="h-4 w-4 accent-[#90B96D]"
          />
        </label>

        {/* Institution Logo / Profile Photo (File Upload OR URL Link) */}
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-[#E8EFE4] text-[#214A1E]">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={school.name} className="h-full w-full object-cover" />
            ) : (
              <Upload className="h-6 w-6 opacity-60" />
            )}
          </div>
          <div className="flex-1 space-y-2">
            <div>
              <div className="text-[13px] font-semibold text-foreground">
                School Profile Photo / Logo
              </div>
              <p className="text-[11.5px] text-muted-foreground">
                Paste a direct image link (https://...) or upload a PNG/JPG/WebP file.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://example.com/school-logo.png"
                className={`${inputClass} flex-1 min-w-[200px]`}
              />
              <label className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[12px] font-semibold text-foreground hover:border-primary/40">
                {uploadingLogo ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploadingLogo ? "Uploading..." : "Upload File"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Institution Type</label>
            <select
              value={institutionType}
              onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
              className={inputClass}
            >
              <option value="SCHOOL">School</option>
              <option value="COLLEGE">College</option>
              <option value="SCHOOL_AND_COLLEGE">School &amp; College</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Established Year</label>
            <input
              type="number"
              value={establishedYear}
              onChange={(e) => setEstablishedYear(e.target.value)}
              placeholder="e.g. 1998"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Website</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.edu.bd"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Division</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className={inputClass}
            >
              <option value="">Select division</option>
              {BANGLADESH_DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">District</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className={inputClass}
            >
              <option value="">Select district</option>
              {BANGLADESH_DISTRICTS.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Upazila / Thana</label>
            <input
              value={upazila}
              onChange={(e) => setUpazila(e.target.value)}
              placeholder="Mirpur"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-[12px] font-medium text-muted-foreground">Full Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, area, postal code"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Contact Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+880..."
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">Public Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="info@school.edu.bd"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-[12px] font-medium text-muted-foreground">Education Levels</label>
            <div className="flex flex-wrap gap-2 pt-1">
              {ALL_LEVELS.map((lvl) => {
                const active = levels.includes(lvl.value);
                return (
                  <button
                    key={lvl.value}
                    type="button"
                    onClick={() => toggleLevel(lvl.value)}
                    className={`rounded-full border px-3.5 py-1 text-[12px] font-semibold transition-colors ${
                      active
                        ? "border-[#90B96D] bg-[#90B96D] text-white"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              Principal Name (Public)
            </label>
            <input
              value={principalName}
              onChange={(e) => setPrincipalName(e.target.value)}
              placeholder="Prof. ..."
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-medium text-muted-foreground">
            Principal Message (Optional)
          </label>
          <textarea
            rows={2}
            value={principalMessage}
            onChange={(e) => setPrincipalMessage(e.target.value)}
            placeholder="Brief welcome statement for prospective families..."
            className={areaClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              About Institution (English)
            </label>
            <textarea
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Brief overview, history, and strengths..."
              className={areaClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-medium text-muted-foreground">
              About Institution (Bengali)
            </label>
            <textarea
              rows={3}
              value={aboutBn}
              onChange={(e) => setAboutBn(e.target.value)}
              placeholder="প্রতিষ্ঠানের সংক্ষিপ্ত পরিচিতি..."
              className={areaClass}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Public Profile
          </Button>
        </div>
      </form>

      {/* Historical Results Manager */}
      <div className="space-y-5 rounded-2xl border border-border bg-card p-6">
        <div>
          <h2 className="text-[16px] font-semibold text-foreground">
            Historical Result Summaries
          </h2>
          <p className="text-[12.5px] text-muted-foreground">
            Publish aggregate yearly or class-wise pass rates without any individual student data.
          </p>
        </div>

        <form onSubmit={handleAddResult} className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          <input
            type="number"
            required
            value={rYear}
            onChange={(e) => setRYear(e.target.value)}
            placeholder="Year"
            className={inputClass}
          />
          <input
            required
            value={rExam}
            onChange={(e) => setRExam(e.target.value)}
            placeholder="Exam label"
            className={inputClass}
          />
          <input
            value={rClass}
            onChange={(e) => setRClass(e.target.value)}
            placeholder="Class (opt.)"
            className={inputClass}
          />
          <input
            type="number"
            required
            min={1}
            value={rAppeared}
            onChange={(e) => setRAppeared(e.target.value)}
            placeholder="Appeared"
            className={inputClass}
          />
          <input
            type="number"
            required
            min={0}
            value={rPassed}
            onChange={(e) => setRPassed(e.target.value)}
            placeholder="Passed"
            className={inputClass}
          />
          <input
            type="number"
            step="0.01"
            min={0}
            max={5}
            value={rAvgGpa}
            onChange={(e) => setRAvgGpa(e.target.value)}
            placeholder="Avg GPA"
            className={inputClass}
          />
          <div className="col-span-2 flex justify-end sm:col-span-6">
            <Button type="submit" variant="outline" disabled={resBusy}>
              {resBusy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Add / Update Result Summary
            </Button>
          </div>
        </form>

        {historicalResults.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11.5px] uppercase text-muted-foreground">
                  <th className="py-2 pr-3">Year</th>
                  <th className="py-2 pr-3">Exam</th>
                  <th className="py-2 pr-3">Appeared</th>
                  <th className="py-2 pr-3">Passed</th>
                  <th className="py-2 pr-3">Avg GPA</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {historicalResults.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{row.year}</td>
                    <td className="py-2.5 pr-3">
                      {row.examLabel}
                      {row.className ? ` (${row.className})` : ""}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{row.appearedCount}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{row.passedCount}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums">
                      {row.averageGpa !== null ? row.averageGpa.toFixed(2) : "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteResult(row.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Delete result summary"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
