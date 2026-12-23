import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ensureSiteConfig } from "@/lib/db/context";
import { PublicHeader } from "@/components/directory/public-header";
import { TrackApplicationForm } from "@/components/admissions/track-application-form";
import { SmoothScroll } from "@/components/shared/smooth-scroll";

export const metadata: Metadata = {
  title: "Track Admission Application",
  description:
    "Check your online school admission application status using your tracking code and guardian phone number.",
};

export const dynamic = "force-dynamic";

export default async function TrackAdmissionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const initialCode = typeof sp.code === "string" ? sp.code : "";
  const schoolSlug = typeof sp.school === "string" ? sp.school.trim() : "";
  const backHref = schoolSlug ? `/schools/${encodeURIComponent(schoolSlug)}` : "/";
  const backLabel = schoolSlug ? "Back to school profile" : "Back to home";
  const siteConfig = await ensureSiteConfig().catch(() => null);
  const siteName = siteConfig?.siteName ?? "School Portal";

  return (
    <>
      <PublicHeader siteName={siteName} />
      <SmoothScroll>
        <div className="dashboard-typography flex min-h-dvh flex-col bg-background pt-[calc(4.5rem+env(safe-area-inset-top,0px))] text-foreground">
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:py-10 lg:py-14">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>

          <div className="mt-6">
            <span className="inline-block -rotate-1 rounded-full bg-[#214A1E] px-3 py-1 text-[11px] font-semibold text-white">
              Live Status Tracker
            </span>
            <h1 className="mt-3 text-[28px] font-extrabold tracking-tight text-foreground sm:text-[34px]">
              Track Admission Application
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
              Check your live admission progress, verify or complete your application fee payment, and read updates from the school office.
            </p>
          </div>

          <div className="mt-8">
            <TrackApplicationForm initialCode={initialCode} />
          </div>
          </main>
        </div>
      </SmoothScroll>
    </>
  );
}
