/**
 * Development preview flag.
 * While developing, portals open directly without forcing login on every reload.
 * Before production launch, set REQUIRE_PORTAL_AUTH=true (and in production NODE_ENV,
 * auth is ALWAYS enforced regardless of this flag).
 */
export const IS_DEV_AUTH_BYPASS =
  process.env.NODE_ENV !== "production" &&
  process.env.REQUIRE_PORTAL_AUTH !== "true";
