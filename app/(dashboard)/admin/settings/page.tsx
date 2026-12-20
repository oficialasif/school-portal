import { ensureSiteConfig } from "@/lib/db/context";
import { requirePageRole } from "@/lib/auth/session";
import { PlatformSettingsForm } from "@/components/admin/platform-settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePageRole(["ADMIN"], { notFoundOnForbidden: true });
  const config = await ensureSiteConfig();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Manage site identity, feature switches, and maintenance mode.
        </p>
      </div>

      <PlatformSettingsForm
        initial={{
          siteName: config.siteName,
          appVersion: config.appVersion,
          maintenanceMode: config.maintenanceMode,
          maintenanceMessage: config.maintenanceMessage ?? "",
          allowRegistration: config.allowRegistration,
          enableGuardianPortal: config.enableGuardianPortal,
          enableStudentPortal: config.enableStudentPortal,
          enableOnlinePayments: config.enableOnlinePayments,
        }}
      />
    </div>
  );
}
