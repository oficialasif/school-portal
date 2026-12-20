import Link from "next/link";
import { SmoothScroll } from "@/components/shared/smooth-scroll";

export default function PrivacyPage() {
  return (
    <SmoothScroll>
      <main className="mx-auto min-h-screen w-full max-w-2xl px-6 py-12 sm:py-16">
        <Link href="/" className="text-[13px] text-muted-foreground hover:text-foreground">
          ← Back
        </Link>

        <h1 className="mt-6 text-[28px] font-medium tracking-tight text-foreground">
          Privacy policy
        </h1>
        <p className="mt-2 font-mono text-[12px] text-muted-foreground tabular-nums">
          Updated December 2026
        </p>

        <div className="mt-8 space-y-6 text-[14px] leading-6 text-foreground/85">
          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Data collected</h2>
            <p>
              Student names, enrollment details, attendance records, exam marks, fee invoices,
              payment receipts, teacher assignments, and verified guardian contact information.
            </p>
          </section>

          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Access control</h2>
            <p>
              Records are restricted by role, school scope, class assignment, and verified
              guardian-student relationship. Guardians view only their linked children.
            </p>
          </section>

          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Cookies</h2>
            <p>
              Strictly necessary HTTP-only cookies manage authentication sessions, security,
              and consent preferences. Optional cookies remain off unless explicitly enabled.
            </p>
          </section>

          <section className="space-y-2 border-t border-border pt-6">
            <h2 className="text-[15px] font-medium text-foreground">Security & retention</h2>
            <p>
              Passwords are stored using modern salted hashing. Financial and audit records are
              append-only. Requests for correction or deletion are handled through the school
              administration office.
            </p>
          </section>
        </div>
      </main>
    </SmoothScroll>
  );
}
