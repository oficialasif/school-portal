import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ForcePasswordChangeModal } from "@/components/auth/force-password-change-modal";
import { IS_DEV_AUTH_BYPASS } from "@/lib/auth/dev-mode";
import { getCurrentUser } from "@/lib/auth/session";
import { ensureSiteConfig } from "@/lib/db/context";
import { parsePortalThemes } from "@/lib/theme/presets";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const [user, siteConfig] = await Promise.all([
    getCurrentUser(),
    ensureSiteConfig().catch(() => null),
  ]);
  if (!user) {
    redirect("/login");
  }

  const portalThemes = parsePortalThemes(siteConfig?.portalThemes);
  const globalColors = siteConfig
    ? {
        brandSoft: siteConfig.brandSoft,
        brandBright: siteConfig.brandBright,
        brandPrimary: siteConfig.brandPrimary,
        brandDeep: siteConfig.brandDeep,
      }
    : undefined;

  return (
    <DashboardShell
      devPreview={IS_DEV_AUTH_BYPASS}
      siteName={siteConfig?.siteName ?? "School Portal"}
      globalTheme={globalColors}
      portalThemes={portalThemes}
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
      }}
    >
      {user.mustChangePassword ? (
        <ForcePasswordChangeModal userEmail={user.email} userRole={user.role} />
      ) : (
        children
      )}
    </DashboardShell>
  );
}
