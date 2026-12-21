"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PORTALS, type PortalRole } from "@/lib/navigation/portals";
import { LanguageSwitcher, useLanguage } from "@/lib/i18n/language-context";
import { ThemeToggle } from "@/components/shared/theme-provider";
import { NotificationBell } from "@/components/shared/notification-bell";
import { signOut } from "@/lib/auth/auth-client";
import { BrandWordmark } from "@/components/shared/brand-wordmark";
import {
  getPresetById,
  themeToCssVars,
  type PortalThemeMap,
  type ThemeColors,
} from "@/lib/theme/presets";

const EASE = [0.22, 1, 0.36, 1] as const;

interface NavItem {
  label: string;
  href: string;
  icon:
    | "dashboard"
    | "users"
    | "book"
    | "check"
    | "file"
    | "wallet"
    | "receipt"
    | "calendar"
    | "shield"
    | "building"
    | "palette"
    | "settings";
}

const ICONS = {
  dashboard: LayoutDashboard,
  users: Users,
  book: BookOpen,
  check: CheckSquare,
  file: FileText,
  wallet: Wallet,
  receipt: Receipt,
  calendar: CalendarDays,
  shield: ShieldCheck,
  building: Building2,
  palette: Palette,
  settings: Settings,
};

const NAV_BY_ROLE: Record<PortalRole, NavItem[]> = {
  admin: [
    { label: "overview", href: "/admin", icon: "dashboard" },
    { label: "schools", href: "/admin/schools", icon: "building" },
    { label: "themes", href: "/admin/themes", icon: "palette" },
    { label: "settings", href: "/admin/settings", icon: "settings" },
  ],
  principal: [
    { label: "overview", href: "/principal", icon: "dashboard" },
    { label: "academics", href: "/principal/academics", icon: "book" },
    { label: "groupsTools", href: "/principal/groups", icon: "building" },
    { label: "students", href: "/principal/students", icon: "users" },
    { label: "staff", href: "/principal/staff", icon: "users" },
    { label: "schedules", href: "/principal/schedules", icon: "calendar" },
    { label: "performance", href: "/principal/performance", icon: "check" },
    { label: "accounts", href: "/principal/accounts", icon: "wallet" },
    { label: "exams", href: "/principal/exams", icon: "file" },
    { label: "notices", href: "/principal/notices", icon: "calendar" },
    { label: "admissions", href: "/principal/admissions", icon: "file" },
    { label: "documents", href: "/principal/documents", icon: "shield" },
    { label: "publicProfile", href: "/principal/profile", icon: "building" },
    { label: "credentials", href: "/principal/credentials", icon: "shield" },
    { label: "activityLeaves", href: "/principal/audit", icon: "check" },
    { label: "security", href: "/principal/security", icon: "settings" },
  ],
  teacher: [
    { label: "attendanceMarks", href: "/teacher", icon: "check" },
    { label: "homeworkRoutine", href: "/teacher/homework", icon: "book" },
  ],
  accountant: [
    { label: "overview", href: "/accountant", icon: "wallet" },
    { label: "receipts", href: "/accountant/receipts", icon: "receipt" },
  ],
  student: [
    { label: "overview", href: "/student", icon: "dashboard" },
    { label: "routineHomework", href: "/student/routine", icon: "calendar" },
    { label: "reportCard", href: "/student/report-card", icon: "file" },
  ],
  guardian: [
    { label: "children", href: "/guardian", icon: "users" },
    { label: "leaveRequest", href: "/guardian/leave", icon: "file" },
  ],
};

function detectRole(pathname: string): PortalRole {
  const segment = pathname.split("/")[1];
  if (
    segment === "admin" ||
    segment === "principal" ||
    segment === "teacher" ||
    segment === "accountant" ||
    segment === "student" ||
    segment === "guardian"
  ) {
    return segment;
  }
  return "admin";
}

export function DashboardShell({
  children,
  devPreview,
  siteName = "School Portal",
  globalTheme,
  portalThemes = {},
  user,
}: {
  children: ReactNode;
  devPreview: boolean;
  siteName?: string;
  globalTheme?: ThemeColors;
  portalThemes?: PortalThemeMap;
  user: {
    name: string;
    email: string;
    role: string;
  };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const role = detectRole(pathname);
  const currentPortal = PORTALS.find((p) => p.role === role) ?? PORTALS[0];
  const navItems = NAV_BY_ROLE[role];

  // Resolve per-portal theme preset if Admin assigned one; otherwise fall back to global theme
  const assignedPreset = getPresetById(portalThemes[role]);
  const activeThemeVars = assignedPreset
    ? themeToCssVars(assignedPreset)
    : globalTheme
    ? themeToCssVars(globalTheme)
    : undefined;

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex h-10 items-center justify-between px-2">
          <Link href="/portal" className="inline-flex items-center">
            <BrandWordmark siteName={siteName} className="text-[17px]" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="text-muted-foreground hover:text-foreground lg:hidden"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <nav className="mt-6 flex flex-col gap-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const active =
              !item.href.includes("#") && pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[14px] transition-colors",
                  active
                    ? "font-medium text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`sidebar-active-${role}`}
                    transition={{ duration: 0.2, ease: EASE }}
                    className="absolute inset-0 -z-10 rounded-lg bg-sidebar-accent"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span className="truncate">{t(item.label)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-sidebar-border pt-3">
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium text-foreground">
              {user.name}
            </div>
            <div className="truncate font-mono text-[11px] text-muted-foreground">
              {user.role}
            </div>
          </div>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{t("signOut")}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={activeThemeVars} className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/25 lg:hidden"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.24, ease: EASE }}
              className="fixed inset-y-0 left-0 z-50 w-[260px] border-r border-sidebar-border bg-sidebar lg:hidden"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="text-muted-foreground hover:text-foreground lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            </button>
            <span className="text-[14px] font-medium text-foreground">
              {currentPortal.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 print:hidden">
            <NotificationBell />
            <ThemeToggle />
            <LanguageSwitcher />
            {devPreview && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Dev mode
              </span>
            )}
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              {user.email}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
