import { ensureSiteConfig } from "@/lib/db/context";
import { LandingContent } from "@/components/marketing/landing-content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const siteConfig = await ensureSiteConfig().catch(() => null);
  const siteName = siteConfig?.siteName ?? "School Portal";

  return <LandingContent siteName={siteName} />;
}
