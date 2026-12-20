import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Always use the active browser origin so localhost, Vercel previews, and custom domains work seamlessly
  baseURL:
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
});

export const { signIn, signOut, useSession } = authClient;
