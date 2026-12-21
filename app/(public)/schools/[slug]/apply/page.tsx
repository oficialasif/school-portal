import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock } from "lucide-react";
import { ensureSiteConfig } from "@/lib/db/context";
import { getPublicAdmissionCyclesForSchool } from "@/modules/admissions/queries";
import { PublicHeader } from "@/components/directory/public-header";
import { PublicApplyForm } from "@/components/admissions/public-apply-form";
import { SmoothScroll } from "@/components/shared/smooth-scroll";

export const dynamic = "force-dynamic";

export default async function SchoolApplyPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const cycleParam = typeof sp.cycle === "string" ? sp.cycle : undefined;

  const [siteConfig, school] = await Promise.all([
    ensureSiteConfig().catch(() => null),
    getPublicAdmissionCyclesForSchool(slug),
  ]);

  if (!school) notFound();

  const siteName = siteConfig?.siteName ?? "School Portal";

  return (
    <>
      <PublicHeader siteName={siteName} />
      <SmoothScroll>
        <div className="flex min-h-screen flex-col bg-background pt-[72px] text-foreground">
          <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:px-8 lg:py-14">
          <Link
            href={`/schools/${school.slug}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {school.name}
          </Link>

          <div className="mt-6">
            <span className="inline-block -rotate-1 rounded-full bg-[#16B88D] px-3 py-1 text-[11px] font-semibold text-white">
              Online Admission
            </span>
            <h1 className="mt-3 text-[28px] font-extrabold tracking-tight text-foreground sm:text-[34px]">
              Apply to {school.name}
            </h1>
            <p className="mt-2 text-[14px] text-muted-foreground">
              Complete the form below carefully. Your tracking code can be used anytime on the{" "}
              <Link href="/admissions/track" className="font-semibold text-[#FF6B35] hover:underline">
                status tracker
              </Link>
              .
            </p>
          </div>

          <div className="mt-8">
            {school.admissionCycles.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
                <CalendarClock className="mx-auto h-10 w-10 text-muted-foreground/60" />
                <h2 className="mt-4 text-[18px] font-bold text-foreground">
                  No open admission cycles
                </h2>
                <p className="mx-auto mt-2 max-w-md text-[13.5px] text-muted-foreground">
                  This institution is not currently accepting online applications. Check back later
                  or contact the administration office directly.
                </p>
              </div>
            ) : (
              <PublicApplyForm
                schoolSlug={school.slug}
                schoolName={school.name}
                cycles={school.admissionCycles}
                defaultCycleId={cycleParam}
              />
            )}
          </div>
          </main>
        </div>
      </SmoothScroll>
    </>
  );
}
