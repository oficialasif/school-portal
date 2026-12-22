import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Geist_Mono, Hind_Siliguri, Noto_Sans_Bengali } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { CookieConsent } from "@/components/shared/cookie-consent";
import { LanguageProvider, type Locale } from "@/lib/i18n/language-context";
import { SITE_METADATA } from "@/lib/i18n/site-metadata";
import { ThemeProvider, type ColorMode } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/shared/toast-provider";
import { ensureSiteConfig } from "@/lib/db/context";
import { themeToCssVars } from "@/lib/theme/presets";

const ibmPlexMono = localFont({
  src: [
    { path: "./fonts/IBMPlexMono-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexMono-Italic.ttf", weight: "400", style: "italic" },
    { path: "./fonts/IBMPlexMono-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexMono-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexMono-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-ibm-plex-mono",
  display: "swap",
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

const shohidTahmidTamin = localFont({
  src: [
    {
      path: "./fonts/ShohidTahmidTamin-Regular.ttf",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "./fonts/ShohidTahmidTamin-Italic.ttf",
      weight: "400 700",
      style: "italic",
    },
  ],
  variable: "--font-shohid-tahmid-tamin",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7FAF5" },
    { media: "(prefers-color-scheme: dark)", color: "#0F170E" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale: Locale = cookieStore.get("sms_lang")?.value === "bn" ? "bn" : "en";
  const meta = SITE_METADATA[locale];

  return {
    metadataBase: new URL(appUrl),
    title: {
      default: meta.title,
      template: meta.template,
    },
    description: meta.description,
    appleWebApp: {
      capable: true,
      title: meta.brand,
      statusBarStyle: "default",
    },
    icons: {
      icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
      shortcut: "/icon.svg",
      apple: "/icon.svg",
    },
    openGraph: {
      type: "website",
      url: "/",
      siteName: meta.brand,
      title: meta.title,
      description: meta.socialDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.socialDescription,
    },
  };
}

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
      className={`${ibmPlexMono.variable} ${geistMono.variable} ${hindSiliguri.variable} ${notoBengali.variable} ${shohidTahmidTamin.variable} ${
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
