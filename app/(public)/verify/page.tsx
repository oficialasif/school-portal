import type { Metadata } from "next";
import { ensureSiteConfig } from "@/lib/db/context";
import { PublicHeader } from "@/components/directory/public-header";
import { VerifyLookupForm } from "@/components/verification/verify-lookup-form";
import { SmoothScroll } from "@/components/shared/smooth-scroll";

export const metadata: Metadata = {
  title: "Verify Official Document",
  description:
    "Verify official school receipts, transcripts, admit cards, ID cards, testimonials, and transfer certificates securely online.",
};

export const dynamic = "force-dynamic";

export default async function VerifyHomePage() {
  const siteConfig = await ensureSiteConfig().catch(() => null);
  const siteName = siteConfig?.siteName ?? "School Portal";

  return (
    <>
      <PublicHeader siteName={siteName} />
      <SmoothScroll>
        <div className="dashboard-typography flex min-h-dvh flex-col bg-background pt-[calc(4.5rem+env(safe-area-inset-top,0px))] text-foreground">
          <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:py-14">
          <span className="inline-block -rotate-1 rounded-full bg-[#90B96D] px-3.5 py-1 text-[11.5px] font-semibold text-white">
            Anti-Forgery Verification
          </span>
          <h1 className="mt-4 text-[30px] font-extrabold tracking-tight text-foreground sm:text-[38px]">
            Verify Official Document
          </h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
            Enter the verification code printed on an official receipt, transcript, admit card,
            ID card, testimonial, or transfer certificate. No personal student details are shown.
          </p>

          <div className="mt-8">
            <VerifyLookupForm />
          </div>
          </main>
        </div>
      </SmoothScroll>
    </>
  );
}
