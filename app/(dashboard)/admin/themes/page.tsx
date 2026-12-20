import { ensureSiteConfig } from "@/lib/db/context";
import { requirePageRole } from "@/lib/auth/session";
import { parsePortalThemes } from "@/lib/theme/presets";
import { ThemeSettingsForm } from "@/components/admin/theme-settings-form";

export const dynamic = "force-dynamic";

export default async function AdminThemesPage() {
  await requirePageRole(["ADMIN"], { notFoundOnForbidden: true });
  const config = await ensureSiteConfig();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Themes
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Customize the global palette and assign distinct themes to each portal.
        </p>
      </div>

      <ThemeSettingsForm
        initial={{
          brandSoft: config.brandSoft,
          brandBright: config.brandBright,
          brandPrimary: config.brandPrimary,
          brandDeep: config.brandDeep,
          portalThemes: parsePortalThemes(config.portalThemes),
        }}
      />
    </div>
  );
}
