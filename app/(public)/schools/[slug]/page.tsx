import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Building2,
  Calendar,
  Globe,
  GraduationCap,
  Home,
  Mail,
  MapPin,
  Phone,
  SearchX,
  TrendingUp,
  UserCircle2,
  Users,
} from "lucide-react";
import { ensureSiteConfig } from "@/lib/db/context";
import { getPublicSchoolBySlug } from "@/modules/directory/queries";
import { getPublicAdmissionCyclesForSchool } from "@/modules/admissions/queries";
import { PublicHeader } from "@/components/directory/public-header";
import { SmoothScroll } from "@/components/shared/smooth-scroll";
import { AnimatedProgressBar } from "@/components/shared/gsap-effects";
import { SchoolPerformanceSection } from "@/components/charts/school-performance-section";
import type { EducationLevel, InstitutionType } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<InstitutionType, string> = {
  SCHOOL: "School",
  COLLEGE: "College",
  SCHOOL_AND_COLLEGE: "School & College",
};

const LEVEL_LABELS: Record<EducationLevel, string> = {
  PRIMARY: "Primary",
  SECONDARY: "Secondary",
  HIGHER_SECONDARY: "Higher Secondary",
};

export default async function PublicSchoolProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [siteConfig, school, admissionData] = await Promise.all([
    ensureSiteConfig().catch(() => null),
    getPublicSchoolBySlug(slug),
    getPublicAdmissionCyclesForSchool(slug).catch(() => null),
  ]);

  const siteName = siteConfig?.siteName ?? "School Portal";

  if (!school) {
    const queryLabel = decodeURIComponent(slug);
    return (
      <>
        <PublicHeader siteName={siteName} />
        <SmoothScroll>
          <div className="flex min-h-screen flex-col bg-background pt-[72px] text-foreground">
            <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 py-20 text-center sm:px-8">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FFF0E9] text-[#214A1E] shadow-sm dark:bg-[#214A1E]/15">
                <SearchX className="h-10 w-10" strokeWidth={1.6} />
              </div>
              <span className="mt-6 rounded-full bg-muted px-3 py-1 font-mono text-[11.5px] font-semibold text-muted-foreground">
                “{queryLabel}”
              </span>
              <h1 className="mt-4 text-[28px] font-extrabold tracking-tight text-foreground sm:text-[34px]">
                Institution Not Found
              </h1>
              <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
                No verified or publicly listed school/college matched your search. Please double-check
                the <strong>EIIN number</strong> or <strong>institution name</strong> and try again
                from the search icon in the navbar.
              </p>
              <Link
                href="/"
                className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-[#182317] px-7 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#214A1E] dark:bg-primary dark:text-primary-foreground"
              >
                <Home className="h-4 w-4" />
                Go Home
              </Link>
            </main>
          </div>
        </SmoothScroll>
      </>
    );
  }

  const openCycles = admissionData?.admissionCycles ?? [];
  const totalOpenSeats = openCycles.reduce((sum, c) => sum + c.seatLimit, 0);
  const nearestDeadline = openCycles
    .map((c) => c.closesAt)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  const locationLine =
    [school.upazila, school.district, school.division].filter(Boolean).join(", ") ||
    school.location;

  return (
    <>
      <PublicHeader siteName={siteName} />
      <SmoothScroll>
        <div className="flex min-h-screen flex-col bg-background pt-[72px] text-foreground">
          <main className="flex-1">
          {/* Cover Banner + Clean Identity BELOW Cover (Name never overlaps cover!) */}
          <section className="border-b border-border bg-card">
            <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#214A1E] via-[#335C30] to-[#152414] sm:h-56 lg:h-64">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#90B96D]/25 blur-[80px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 right-8 h-72 w-72 rounded-full bg-[#B6CBA5]/20 blur-[85px]"
              />
              <div className="mx-auto flex h-full w-full max-w-[1160px] items-start px-5 pt-24 sm:px-8 sm:pt-28">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-3.5 py-1.5 text-[12.5px] font-medium text-white/95 backdrop-blur-sm transition-colors hover:bg-black/50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to home
                </Link>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[1160px] px-5 pb-10 sm:px-8 lg:pb-12">
              {/* ONLY the logo overlaps the cover bottom */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="relative -mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-card bg-[#E8EFE4] text-[#214A1E] shadow-lg sm:-mt-14 sm:h-28 sm:w-28">
                  {school.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={school.logoUrl}
                      alt={school.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-11 w-11" strokeWidth={1.7} />
                  )}
                </div>

                <Link
                  href="/login"
                  className="mt-4 inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#214A1E] px-6 text-[13px] font-bold text-[#E8EFE4] transition-colors hover:bg-[#335C30]"
                >
                  Portal Sign In
                </Link>
              </div>

              {/* School Name, Badges & Location — Cleanly BELOW the cover photo */}
              <div className="mt-5">
                <div className="flex flex-wrap items-center gap-2">
                  {school.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#214A1E] px-2.5 py-0.5 text-[11px] font-semibold text-[#E8EFE4]">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#90B96D]" />
                      Verified Institution
                    </span>
                  )}
                  <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-foreground/80">
                    {TYPE_LABELS[school.institutionType]}
                  </span>
                  {school.eiin && (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground/80">
                      EIIN: {school.eiin}
                    </span>
                  )}
                </div>

                <h1 className="mt-3 text-[28px] font-extrabold leading-tight tracking-[-0.025em] text-foreground sm:text-[38px]">
                  {school.name}
                </h1>
                {school.nameBn && (
                  <p className="mt-0.5 text-[15.5px] text-muted-foreground">{school.nameBn}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-muted-foreground">
                  {locationLine && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#214A1E]" />
                      {locationLine}
                    </span>
                  )}
                  {school.establishedYear && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#90B96D]" />
                      Est. {school.establishedYear}
                    </span>
                  )}
                </div>
              </div>

              {/* Admission Period Banner — Shown automatically when admissions are open */}
              {openCycles.length > 0 && (
                <div className="mt-7 flex flex-col justify-between gap-5 rounded-3xl bg-[#214A1E] p-6 text-[#E8EFE4] sm:flex-row sm:items-center sm:p-7">
                  <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#90B96D]/25 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#E8EFE4]">
                      <span className="h-2 w-2 rounded-full bg-[#90B96D]" />
                      Admission Period Open
                    </span>
                    <h2 className="mt-3 text-[22px] font-extrabold tracking-tight text-white">
                      {openCycles.length} Active Admission{" "}
                      {openCycles.length === 1 ? "Cycle" : "Cycles"} Accepting Applications
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-[#E8EFE4]/85">
                      <span>
                        <strong className="text-white">Total Seats:</strong> {totalOpenSeats}
                      </span>
                      {nearestDeadline && (
                        <span>
                          <strong className="text-white">Deadline:</strong>{" "}
                          {new Date(nearestDeadline).toISOString().slice(0, 10)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2.5">
                    <Link
                      href={`/schools/${school.slug}/apply`}
                      className="inline-flex h-11 items-center justify-center rounded-full bg-[#E8EFE4] px-6 text-[13.5px] font-bold text-[#214A1E] transition-colors hover:bg-white"
                    >
                      Apply Online
                    </Link>
                    <Link
                      href={`/admissions/track?school=${encodeURIComponent(school.slug)}`}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-[#E8EFE4]/30 px-5 text-[13px] font-semibold text-[#E8EFE4] transition-colors hover:bg-white/10"
                    >
                      Track Application
                    </Link>
                  </div>
                </div>
              )}

              {/* KPI Strip */}
              <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
                    <Users className="h-4 w-4 text-[#90B96D]" />
                    Active Students
                  </div>
                  <div className="mt-2 text-[28px] font-extrabold tracking-tight text-foreground tabular-nums">
                    {school.stats.students}
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
                    <GraduationCap className="h-4 w-4 text-[#214A1E]" />
                    Faculty &amp; Staff
                  </div>
                  <div className="mt-2 text-[28px] font-extrabold tracking-tight text-foreground tabular-nums">
                    {school.stats.teachers}
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
                    <BookOpen className="h-4 w-4 text-[#90B96D]" />
                    Active Classes
                  </div>
                  <div className="mt-2 text-[28px] font-extrabold tracking-tight text-foreground tabular-nums">
                    {school.stats.classes}
                  </div>
                </div>
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-muted-foreground">
                    <TrendingUp className="h-4 w-4 text-[#214A1E]" />
                    Latest Pass Rate
                  </div>
                  <div className="mt-2 text-[28px] font-extrabold tracking-tight text-foreground tabular-nums">
                    {school.stats.latestPassRate !== null
                      ? `${school.stats.latestPassRate}%`
                      : "—"}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main Content */}
          <section className="mx-auto grid w-full max-w-[1160px] grid-cols-1 gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:py-14">
            {/* Left Column */}
            <div className="space-y-8 lg:col-span-8">
              {/* Overview */}
              {(school.about || school.aboutBn) && (
                <div className="rounded-3xl border border-border bg-card p-7">
                  <h2 className="text-[19px] font-bold text-foreground">About the Institution</h2>
                  {school.about && (
                    <p className="mt-3 whitespace-pre-line text-[14.5px] leading-[1.75] text-muted-foreground">
                      {school.about}
                    </p>
                  )}
                  {school.aboutBn && (
                    <p className="mt-3 whitespace-pre-line border-t border-border pt-3 text-[14.5px] leading-[1.75] text-muted-foreground">
                      {school.aboutBn}
                    </p>
                  )}
                </div>
              )}

              {/* Performance Category (A / B / C / D) & Year-Filterable Analytics Graph */}
              <SchoolPerformanceSection
                historicalResults={school.historicalResults}
                fallbackSummary={school.performanceSummary}
              />

              {/* Historical Results */}
              <div className="rounded-3xl border border-border bg-card p-7">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="text-[19px] font-bold text-foreground">
                      Historical Academic Results
                    </h2>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      Aggregate performance summaries published by the institution.
                    </p>
                  </div>
                </div>

                {school.historicalResults.length === 0 ? (
                  <p className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center text-[13.5px] text-muted-foreground">
                    No historical result summaries have been published yet.
                  </p>
                ) : (
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-border text-[11.5px] uppercase tracking-wider text-muted-foreground">
                          <th className="py-3 pr-3 font-semibold">Year</th>
                          <th className="py-3 pr-3 font-semibold">Exam</th>
                          <th className="py-3 pr-3 font-semibold">Appeared</th>
                          <th className="py-3 pr-3 font-semibold">Passed</th>
                          <th className="py-3 pr-3 font-semibold">Pass Rate</th>
                          <th className="py-3 font-semibold">Avg GPA</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {school.historicalResults.map((row) => (
                          <tr key={row.id}>
                            <td className="py-3.5 pr-3 font-mono font-semibold text-foreground">
                              {row.year}
                            </td>
                            <td className="py-3.5 pr-3 font-medium text-foreground">
                              {row.examLabel}
                              {row.className ? (
                                <span className="ml-1.5 text-[12px] text-muted-foreground">
                                  ({row.className})
                                </span>
                              ) : null}
                            </td>
                            <td className="py-3.5 pr-3 tabular-nums text-muted-foreground">
                              {row.appearedCount}
                            </td>
                            <td className="py-3.5 pr-3 tabular-nums text-muted-foreground">
                              {row.passedCount}
                            </td>
                            <td className="py-3.5 pr-3">
                              <div className="flex items-center gap-2">
                                <AnimatedProgressBar percent={row.passRate} />
                                <span className="font-mono text-[12px] font-semibold text-foreground tabular-nums">
                                  {row.passRate}%
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 font-mono text-[12.5px] text-foreground tabular-nums">
                              {row.averageGpa !== null ? row.averageGpa.toFixed(2) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Live Published Internal Exam Aggregates */}
              {school.recentPublishedExams.length > 0 && (
                <div className="rounded-3xl border border-border bg-card p-7">
                  <h2 className="text-[19px] font-bold text-foreground">
                    Recent Published Assessments
                  </h2>
                  <p className="mt-1 text-[13px] text-muted-foreground">
                    Anonymized class-level aggregates from published internal examinations.
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {school.recentPublishedExams.map((exam) => (
                      <div
                        key={exam.id}
                        className="rounded-2xl border border-border bg-background p-4"
                      >
                        <div className="text-[14px] font-bold text-foreground">{exam.name}</div>
                        <div className="mt-0.5 text-[12px] text-muted-foreground">
                          {exam.className} · {exam.sessionName}
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[13px]">
                          <span className="text-muted-foreground">Pass Rate</span>
                          <span className="font-mono font-bold text-[#90B96D] tabular-nums">
                            {exam.passRate !== null ? `${exam.passRate}%` : "—"}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[13px]">
                          <span className="text-muted-foreground">Average GPA</span>
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {exam.averageGpa !== null ? exam.averageGpa.toFixed(2) : "—"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Sidebar */}
            <aside className="space-y-6 lg:col-span-4">
              {/* Principal */}
              {(school.principalName || school.principalMessage) && (
                <div className="rounded-3xl border border-border bg-card p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E8EFE4] text-[#90B96D] dark:bg-[#90B96D]/15">
                      <UserCircle2 className="h-6 w-6" strokeWidth={1.8} />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Principal
                      </div>
                      <div className="text-[15px] font-bold text-foreground">
                        {school.principalName ?? "Institution Leadership"}
                      </div>
                    </div>
                  </div>
                  {school.principalMessage && (
                    <p className="mt-4 text-[13.5px] leading-[1.68] text-muted-foreground">
                      “{school.principalMessage}”
                    </p>
                  )}
                </div>
              )}

              {/* Contact & Address */}
              <div className="rounded-3xl border border-border bg-card p-6">
                <h3 className="text-[15px] font-bold text-foreground">Contact &amp; Address</h3>
                <ul className="mt-4 space-y-3 text-[13.5px] text-muted-foreground">
                  {school.address && (
                    <li className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#214A1E]" />
                      <span>{school.address}</span>
                    </li>
                  )}
                  {school.phone && (
                    <li className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-[#90B96D]" />
                      <a href={`tel:${school.phone}`} className="hover:text-foreground">
                        {school.phone}
                      </a>
                    </li>
                  )}
                  {school.email && (
                    <li className="flex items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-[#214A1E]" />
                      <a href={`mailto:${school.email}`} className="hover:text-foreground break-all">
                        {school.email}
                      </a>
                    </li>
                  )}
                  {school.website && (
                    <li className="flex items-center gap-2.5">
                      <Globe className="h-4 w-4 shrink-0 text-[#90B96D]" />
                      <a
                        href={school.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-foreground break-all"
                      >
                        {school.website}
                      </a>
                    </li>
                  )}
                </ul>

                <div className="mt-5 border-t border-border pt-4">
                  <div className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Education Levels
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {school.levels.map((lvl) => (
                      <span
                        key={lvl}
                        className="rounded-full bg-[#FFF0E9] px-3 py-1 text-[11.5px] font-semibold text-[#335C30] dark:bg-[#214A1E]/15 dark:text-[#90B96D]"
                      >
                        {LEVEL_LABELS[lvl]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Online Admissions Card */}
              <div className="rounded-3xl border border-border bg-[#182317] p-6 text-white">
                <span className="inline-block rounded-full bg-[#90B96D]/20 px-3 py-1 text-[11px] font-semibold text-[#30E3CA]">
                  Online Admission
                </span>
                <h3 className="mt-3 text-[17px] font-bold">
                  {openCycles.length > 0 ? "Admissions Open" : "Admissions Portal"}
                </h3>
                {openCycles.length > 0 ? (
                  <>
                    <p className="mt-2 text-[13px] leading-relaxed text-white/75">
                      {openCycles.length} active admission{" "}
                      {openCycles.length === 1 ? "cycle is" : "cycles are"} accepting applications.
                    </p>
                    <ul className="mt-3 space-y-2 text-[12.5px] text-white/85">
                      {openCycles.slice(0, 3).map((cycle) => (
                        <li
                          key={cycle.id}
                          className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2"
                        >
                          <span className="font-medium">{cycle.schoolClass.name}</span>
                          <span className="font-mono text-[11px] text-white/70">
                            {cycle.feePaisa > 0
                              ? `৳${(cycle.feePaisa / 100).toLocaleString("en-BD")}`
                              : "Free"}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex flex-col gap-2">
                      <Link
                        href={`/schools/${school.slug}/apply`}
                        className="inline-flex h-10 items-center justify-center rounded-full bg-[#90B96D] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#12a17b]"
                      >
                        Apply Online
                      </Link>
                      <Link
                        href={`/admissions/track?school=${encodeURIComponent(school.slug)}`}
                        className="inline-flex h-9 items-center justify-center rounded-full border border-white/20 px-5 text-[12.5px] font-semibold text-white/85 transition-colors hover:bg-white/10"
                      >
                        Track Application
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-[13px] leading-relaxed text-white/75">
                      No admission cycles are currently open. Already applied? Check your status
                      below.
                    </p>
                    <Link
                      href={`/admissions/track?school=${encodeURIComponent(school.slug)}`}
                      className="mt-4 inline-flex h-9 w-full items-center justify-center rounded-full border border-white/20 px-5 text-[12.5px] font-semibold text-white/85 transition-colors hover:bg-white/10"
                    >
                      Track Application
                    </Link>
                  </>
                )}
              </div>
            </aside>
          </section>
          </main>
        </div>
      </SmoothScroll>
    </>
  );
}
