import type { Metadata } from "next";
import Link from "next/link";
import { SmoothScroll } from "@/components/shared/smooth-scroll";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Terms and conditions governing authorized institutional use of the School Portal platform.",
};

export default function TermsPage() {
  return (
    <SmoothScroll>
      <main className="dashboard-typography mx-auto min-h-dvh w-full max-w-2xl px-4 py-10 pt-[calc(2rem+env(safe-area-inset-top,0px))] pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-16">
        <Link href="/" className="text-[13px] text-muted-foreground hover:text-foreground">
          ← Back
        </Link>

        <h1 className="mt-6 text-[28px] font-medium tracking-tight text-foreground">
          Terms of use
        </h1>
        <p className="mt-2 font-mono text-[12px] text-muted-foreground tabular-nums">
          Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-[14px] leading-6 text-foreground/85">
          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Authorized use</h2>
            <p>
              Accounts are issued for authorized school staff, students, and verified guardians.
              Credentials must not be shared.
            </p>
          </section>

          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Record integrity</h2>
            <p>
              Attempts to bypass access controls, alter requests, or misuse student and financial
              data may result in immediate account suspension and audit review.
            </p>
          </section>

          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Official records</h2>
            <p>
              Draft attendance and unpublished marks are provisional. Only submitted attendance,
              approved published results, and issued receipts are official.
            </p>
          </section>
        </div>
      </main>
    </SmoothScroll>
  );
}
