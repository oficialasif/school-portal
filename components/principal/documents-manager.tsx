"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Ban, Check, Copy, ExternalLink, Plus } from "lucide-react";
import {
  FeedbackButton,
  type ButtonFeedbackState,
} from "@/components/shared/feedback-button";
import { toast } from "@/components/shared/toast-provider";
import {
  issueVerificationDocumentAction,
  revokeVerificationDocumentAction,
} from "@/modules/verification/actions";
import type { DocumentType } from "@/generated/prisma/enums";

interface DocRow {
  id: string;
  code: string;
  type: DocumentType;
  title: string;
  referenceNumber: string | null;
  issuedAt: string;
  isRevoked: boolean;
}

const DOC_TYPES: { value: DocumentType; label: string }[] = [
  { value: "RECEIPT", label: "Fee Receipt" },
  { value: "TRANSCRIPT", label: "Transcript / Marksheet" },
  { value: "ADMIT_CARD", label: "Admit Card" },
  { value: "ID_CARD", label: "Student ID Card" },
  { value: "TRANSFER_CERTIFICATE", label: "Transfer Certificate (TC)" },
  { value: "TESTIMONIAL", label: "Testimonial" },
];

function useFeedbackMap() {
  const [states, setStates] = useState<Record<string, ButtonFeedbackState>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const set = (key: string, next: ButtonFeedbackState, resetMs?: number) => {
    if (timers.current[key]) clearTimeout(timers.current[key]);
    setStates((prev) => ({ ...prev, [key]: next }));
    if (resetMs) {
      timers.current[key] = setTimeout(() => {
        setStates((prev) => ({ ...prev, [key]: "idle" }));
      }, resetMs);
    }
  };
  return { get: (key: string): ButtonFeedbackState => states[key] ?? "idle", set };
}

export function DocumentsManager({ documents }: { documents: DocRow[] }) {
  const router = useRouter();
  const feedback = useFeedbackMap();
  const [type, setType] = useState<DocumentType>("TRANSCRIPT");
  const [title, setTitle] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const inputClass =
    "h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    feedback.set("issue-doc", "loading");
    const res = await issueVerificationDocumentAction({ type, title, referenceNumber });
    if (!res.ok) {
      feedback.set("issue-doc", "error", 2000);
      toast.error(res.error ?? "Failed to issue verification code");
      return;
    }
    feedback.set("issue-doc", "added", 2400);
    setTitle("");
    setReferenceNumber("");
    router.refresh();
  };

  const handleRevoke = async (id: string) => {
    const key = `rev-${id}`;
    feedback.set(key, "loading");
    const res = await revokeVerificationDocumentAction(id);
    if (!res.ok) {
      feedback.set(key, "error", 2000);
      toast.error(res.error ?? "Failed to revoke document");
      return;
    }
    feedback.set(key, "added", 1600);
    router.refresh();
  };

  const handleCopy = async (id: string, code: string) => {
    const url = `${window.location.origin}/verify/${code}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        <form
          onSubmit={handleIssue}
          className="space-y-4 rounded-2xl border border-border bg-card p-6"
        >
          <div>
            <h2 className="text-[16px] font-semibold text-foreground">
              Issue Verification Code
            </h2>
            <p className="text-[12.5px] text-muted-foreground">
              Generate an anti-forgery code for printed receipts, transcripts, ID cards, or TCs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as DocumentType)}
              className={inputClass}
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>
                  {dt.label}
                </option>
              ))}
            </select>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g. Annual Transcript 2026)"
              className={inputClass}
            />
            <input
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Ref / Voucher # (opt.)"
              className={inputClass}
            />
            <FeedbackButton
              type="submit"
              state={feedback.get("issue-doc")}
              idleLabel="Issue Code"
              loadingLabel="Issuing..."
              addedLabel="Issued"
              errorLabel="Retry"
              icon={<Plus className="h-4 w-4" />}
            />
          </div>
        </form>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-foreground">Issued Documents</h2>
            <Link
              href="/verify"
              target="_blank"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#214A1E] hover:underline dark:text-[#90B96D]"
            >
              Open Verification Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {documents.length === 0 ? (
            <p className="mt-5 text-[13px] text-muted-foreground">No verification codes issued yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border text-[11.5px] uppercase text-muted-foreground">
                    <th className="py-2 pr-3">Code</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Title</th>
                    <th className="py-2 pr-3">Issued</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {documents.map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-3 pr-3 font-mono text-[12px] font-semibold text-foreground">
                        {doc.code}
                      </td>
                      <td className="py-3 pr-3 text-muted-foreground">
                        {doc.type.replace(/_/g, " ")}
                      </td>
                      <td className="py-3 pr-3 font-medium text-foreground">
                        {doc.title}
                        {doc.referenceNumber && (
                          <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                            #{doc.referenceNumber}
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[12px] text-muted-foreground">
                        {doc.issuedAt}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            doc.isRevoked
                              ? "bg-destructive/15 text-destructive"
                              : "bg-[#E8EFE4] text-[#214A1E] dark:bg-[#90B96D]/20 dark:text-[#30E3CA]"
                          }`}
                        >
                          {doc.isRevoked ? "Revoked" : "Active"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(doc.id, doc.code)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11.5px] font-semibold hover:bg-muted cursor-pointer"
                          >
                            {copiedId === doc.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === doc.id ? "Copied" : "Link"}
                          </button>
                          {!doc.isRevoked && (
                            <FeedbackButton
                              size="sm"
                              variant="outline"
                              celebrate={false}
                              className="h-8 border-destructive/30 text-destructive hover:bg-destructive/10"
                              state={feedback.get(`rev-${doc.id}`)}
                              idleLabel="Revoke"
                              loadingLabel="..."
                              addedLabel="Revoked"
                              icon={<Ban className="h-3.5 w-3.5" />}
                              onClick={() => handleRevoke(doc.id)}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
