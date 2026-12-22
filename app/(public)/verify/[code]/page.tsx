import Link from "next/link";
import { AlertTriangle, ArrowLeft, ShieldX } from "lucide-react";
import { ensureSiteConfig } from "@/lib/db/context";
import { getPublicVerificationDocument } from "@/modules/verification/actions";
import { PublicHeader } from "@/components/directory/public-header";
import { SmoothScroll } from "@/components/shared/smooth-scroll";
import { DrawCheckmark } from "@/components/shared/gsap-effects";

export const dynamic = "force-dynamic";

export default async function VerifyCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);

  const [siteConfig, doc] = await Promise.all([
    ensureSiteConfig().catch(() => null),
    getPublicVerificationDocument(decoded),
  ]);

  const siteName = siteConfig?.siteName ?? "School Portal";

  return (
    <>
      <PublicHeader siteName={siteName} />
      <SmoothScroll>
        <div className="flex min-h-screen flex-col bg-background pt-[72px] text-foreground">
          <main className="mx-auto w-full max-w-xl flex-1 px-5 py-12 sm:px-8">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Check another code
          </Link>

          <div className="mt-6 rounded-3xl border border-border bg-card p-8 text-center">
            {!doc ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                  <ShieldX className="h-8 w-8" />
                </div>
                <h1 className="mt-4 text-[22px] font-extrabold text-foreground">
                  Document Not Found
                </h1>
                <p className="mt-2 text-[14px] text-muted-foreground">
                  No official document matched code{" "}
                  <span className="font-mono font-semibold text-foreground">{decoded}</span>.
                </p>
              </>
            ) : doc.isRevoked ? (
              <>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                  <AlertTriangle className="h-8 w-8" />
                </div>
                <h1 className="mt-4 text-[22px] font-extrabold text-foreground">
                  Document Revoked
                </h1>
                <p className="mt-2 text-[14px] text-muted-foreground">
                  This document ({doc.code}) was issued by{" "}
                  <strong className="text-foreground">{doc.schoolName}</strong> but has since been
                  revoked by the institution.
                </p>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E8EFE4] dark:bg-[#90B96D]/20">
                  <DrawCheckmark size={38} className="text-[#90B96D]" />
                </div>
                <h1 className="mt-4 text-[22px] font-extrabold text-foreground">
                  Authentic Document
                </h1>
                <p className="mt-1 font-mono text-[13px] font-semibold text-[#90B96D]">
                  {doc.code}
                </p>

                <div className="mt-6 space-y-3 rounded-2xl border border-border bg-background p-5 text-left text-[13.5px]">
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">Type</span>
                    <span className="font-semibold text-foreground">
                      {doc.type.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">Title</span>
                    <span className="font-semibold text-foreground">{doc.title}</span>
                  </div>
                  {doc.referenceNumber && (
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">Reference</span>
                      <span className="font-mono font-semibold text-foreground">
                        {doc.referenceNumber}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">Issued By</span>
                    <span className="font-semibold text-foreground">
                      {doc.schoolSlug ? (
                        <Link
                          href={`/schools/${doc.schoolSlug}`}
                          className="hover:text-[#214A1E] hover:underline"
                        >
                          {doc.schoolName}
                        </Link>
                      ) : (
                        doc.schoolName
                      )}
                    </span>
                  </div>
                  {doc.eiin && (
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">EIIN</span>
                      <span className="font-mono font-semibold text-foreground">{doc.eiin}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">Issued On</span>
                    <span className="font-mono font-semibold text-foreground">{doc.issuedAt}</span>
                  </div>
                </div>

                <p className="mt-4 text-[11.5px] text-muted-foreground">
                  No personal student information is disclosed on this public verification page.
                </p>
              </>
            )}
          </div>
          </main>
        </div>
      </SmoothScroll>
    </>
  );
}
