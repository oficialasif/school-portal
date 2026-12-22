import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Geist_Mono, Hind_Siliguri, Noto_Sans_Bengali, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CookieConsent } from "@/components/shared/cookie-consent";
import { LanguageProvider, type Locale } from "@/lib/i18n/language-context";
import { ThemeProvider, type ColorMode } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/shared/toast-provider";
import { ensureSiteConfig } from "@/lib/db/context";
import { themeToCssVars } from "@/lib/theme/presets";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

const notoBengali = Noto_Sans_Bengali({
  variable: "--font-noto-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "SchoolPortal — Unified Multi-School Management Platform",
    template: "%s | SchoolPortal",
  },
  description:
    "A unified multi-school management platform where every institution operates through its own secure, isolated account—featuring a verified directory, online admissions, attendance, examinations, fee management, and guardian access.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "SchoolPortal",
    title: "SchoolPortal — Unified Multi-School Management Platform",
    description:
      "Search verified institutions, apply online, and manage attendance, exams, fees, and guardian updates in one secure system.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SchoolPortal — Unified Multi-School Management Platform",
    description:
      "Search verified institutions, apply online, and manage attendance, exams, fees, and guardian updates in one secure system.",
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [siteConfig, cookieStore] = await Promise.all([
    ensureSiteConfig().catch(() => null),
    cookies(),
  ]);

  const langCookie = cookieStore.get("sms_lang")?.value;
  const initialLocale: Locale = langCookie === "bn" ? "bn" : "en";

  const themeCookie = cookieStore.get("sms_theme")?.value;
  const initialMode: ColorMode = themeCookie === "dark" ? "dark" : "light";

  const brandVars = siteConfig
    ? themeToCssVars({
        brandSoft: siteConfig.brandSoft,
        brandBright: siteConfig.brandBright,
        brandPrimary: siteConfig.brandPrimary,
        brandDeep: siteConfig.brandDeep,
      })
    : undefined;

  return (
    <html
      lang={initialLocale}
      style={brandVars}
      className={`${plusJakarta.variable} ${geistMono.variable} ${hindSiliguri.variable} ${notoBengali.variable} ${
        initialMode === "dark" ? "dark " : ""
      }h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-background text-foreground font-sans"
      >
        <ThemeProvider initialMode={initialMode}>
          <LanguageProvider initialLocale={initialLocale}>
            {children}
            <CookieConsent />
            <Toaster />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
