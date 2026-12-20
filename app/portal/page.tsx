import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPortalHomeForRole } from "@/lib/auth/routes";

export const dynamic = "force-dynamic";

export default async function PortalRedirectPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  redirect(getPortalHomeForRole(user.role));
}
