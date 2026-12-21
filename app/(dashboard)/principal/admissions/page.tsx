import { requireSchoolPageRole } from "@/lib/auth/session";
import { getPrincipalAdmissionsData } from "@/modules/admissions/queries";
import { AdmissionsManager } from "@/components/principal/admissions-manager";

export const dynamic = "force-dynamic";

export default async function PrincipalAdmissionsPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);

  const data = await getPrincipalAdmissionsData(actor.schoolId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Online Admissions
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Publish admission cycles, review submitted applications, and enroll approved students in
          one click.
        </p>
      </div>

      <AdmissionsManager
        sessions={data.sessions}
        classes={data.classes}
        cycles={data.cycles}
        applications={data.applications}
      />
    </div>
  );
}
