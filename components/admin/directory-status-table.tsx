"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, ExternalLink, Globe, Loader2 } from "lucide-react";
import { toast } from "@/components/shared/toast-provider";
import { updateSchoolDirectoryStatusAction } from "@/modules/directory/actions";

interface DirectorySchoolRow {
  id: string;
  name: string;
  slug: string;
  eiin: string;
  location: string;
  isPublicListed: boolean;
  isVerified: boolean;
}

export function DirectoryStatusTable({ schools }: { schools: DirectorySchoolRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggle = async (
    schoolId: string,
    patch: { isPublicListed?: boolean; isVerified?: boolean }
  ) => {
    setBusyId(schoolId);
    const res = await updateSchoolDirectoryStatusAction({ schoolId, ...patch });
    setBusyId(null);

    if (!res.ok) {
      toast.error(res.error ?? "Failed to update directory status");
      return;
    }

    toast.success("Directory status updated");
    router.refresh();
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <h2 className="text-[16px] font-semibold text-foreground">
            Public Directory Listing &amp; Verification
          </h2>
          <p className="text-[12.5px] text-muted-foreground">
            Control which institutions appear on /schools and carry the verified badge.
          </p>
        </div>
        <Link
          href="/schools"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[12px] font-semibold text-foreground hover:border-primary/40 hover:text-primary"
        >
          Open Directory
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {schools.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-muted-foreground">
          No schools registered yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-[11.5px] uppercase text-muted-foreground">
                <th className="py-2.5 pr-3">Institution</th>
                <th className="py-2.5 pr-3">EIIN</th>
                <th className="py-2.5 pr-3">Public Listing</th>
                <th className="py-2.5 pr-3">Verified Badge</th>
                <th className="py-2.5 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {schools.map((school) => {
                const isBusy = busyId === school.id;
                return (
                  <tr key={school.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-foreground">{school.name}</div>
                      <div className="text-[12px] text-muted-foreground">{school.location}</div>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[12px] text-muted-foreground">
                      {school.eiin}
                    </td>
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          toggle(school.id, { isPublicListed: !school.isPublicListed })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                          school.isPublicListed
                            ? "bg-[#E6F8F3] text-[#0F8D6C] dark:bg-[#16B88D]/20 dark:text-[#30E3CA]"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Globe className="h-3 w-3" />
                        )}
                        {school.isPublicListed ? "Listed" : "Hidden"}
                      </button>
                    </td>
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggle(school.id, { isVerified: !school.isVerified })}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                          school.isVerified
                            ? "bg-[#16B88D] text-white"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <BadgeCheck className="h-3 w-3" />
                        {school.isVerified ? "Verified" : "Unverified"}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      {school.isPublicListed ? (
                        <Link
                          href={`/schools/${school.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF6B35] hover:underline"
                        >
                          View
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
