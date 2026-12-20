import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/db/prisma";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/validation/password";

const resolvedAuthUrl =
  process.env.BETTER_AUTH_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

const isHttps = resolvedAuthUrl.startsWith("https://");

export const auth = betterAuth({
  baseURL: resolvedAuthUrl,
  trustedOrigins: [
    resolvedAuthUrl,
    ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
    "https://schoolportal-tan.vercel.app",
  ],
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    // Accounts are issued by Admin (Principal) and Principal (Staff/Student/Guardian)
    disableSignUp: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "STUDENT",
        input: false, // Never allow client to set role via signup request
      },
      schoolId: {
        type: "string",
        required: false,
        input: false, // Derived server-side, never trusted from client
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 10,
      },
      "/sign-up/email": {
        window: 60 * 15,
        max: 5,
      },
    },
  },
  advanced: {
    database: {
      // Postgres primary keys use @db.Uuid, so Better Auth must generate UUIDs
      generateId: () => randomUUID(),
    },
    useSecureCookies: isHttps,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
    },
  },
});

export type Session = typeof auth.$Infer.Session;
