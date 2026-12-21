import { prisma } from "@/lib/db/prisma";
import { requireSchoolPageRole } from "@/lib/auth/session";
import { DocumentsManager } from "@/components/principal/documents-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalDocumentsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);

  const documents = await prisma.verificationDocument.findMany({
    where: { schoolId: actor.schoolId },
    orderBy: { issuedAt: "desc" },
    take: 100,
    select: {
      id: true,
      code: true,
      type: true,
      title: true,
      referenceNumber: true,
      issuedAt: true,
      isRevoked: true,
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Document Verification
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Issue and revoke public verification codes for official receipts, transcripts, ID cards,
          admit cards, and transfer certificates.
        </p>
      </div>

      <DocumentsManager
        documents={documents.map((d) => ({
          ...d,
          issuedAt: d.issuedAt.toISOString().slice(0, 10),
        }))}
      />
    </div>
  );
}
