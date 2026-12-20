import { requireSchoolPageRole } from "@/lib/auth/session";
import { ChangePasswordForm } from "@/components/shared/change-password-form";

export const dynamic = "force-dynamic";

export default async function PrincipalSecurityPage() {
  const actor = await requireSchoolPageRole(["PRINCIPAL"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Security
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Update your password anytime for <span className="font-mono">{actor.email}</span>.
        </p>
      </div>

      <ChangePasswordForm />
    </div>
  );
}
