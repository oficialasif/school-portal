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
  const { locale, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const isNavigating = pendingHref !== null && pendingHref !== pathname;
  const effectivePath = isNavigating ? pendingHref : pathname;

  const role = detectRole(pathname);
  const currentPortal = PORTALS.find((p) => p.role === role) ?? PORTALS[0];
  const navItems = NAV_BY_ROLE[role];

  // For the native-style mobile bottom tab bar:
  // Roles with <= 4 items show all directly; Principal shows 4 core items + "More" drawer trigger.
  const hasMoreTab = navItems.length > 4;
  const mobileTabItems = hasMoreTab
    ? [navItems[0], navItems[3], navItems[1], navItems[7]].filter(Boolean)
    : navItems;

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
    <div className="flex h-full flex-col justify-between overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] scroll-contain">
      <div>
        <div className="flex h-11 items-center justify-between px-2">
          <Link href="/portal" className="inline-flex items-center">
            <BrandWordmark siteName={siteName} className="text-[17px]" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <nav className="mt-5 flex flex-col gap-1 isolate" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const active =
              !item.href.includes("#") && effectivePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  setMobileOpen(false);
                  if (item.href !== pathname) {
                    setPendingHref(item.href);
                  }
                }}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-[color,background-color,transform] duration-150 active:scale-[0.98] lg:h-10 lg:gap-2.5 lg:rounded-lg lg:px-2.5 lg:text-[14.5px]",
                  active
                    ? "font-bold text-sidebar-accent-foreground"
                    : "font-medium text-foreground/75 hover:bg-muted/70 hover:text-foreground hover:translate-x-0.5"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`sidebar-active-${role}`}
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 z-0 rounded-xl bg-sidebar-accent lg:rounded-lg"
                  />
                )}
                <Icon className="relative z-10 h-[18px] w-[18px] shrink-0 lg:h-4 lg:w-4" strokeWidth={active ? 2 : 1.6} />
                <span className="relative z-10 truncate">{t(item.label)}</span>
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
    <div style={activeThemeVars} className="dashboard-typography flex min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block print:hidden">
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
              className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.26, ease: EASE }}
              className="fixed inset-y-0 left-0 z-50 h-dvh w-[min(280px,84vw)] border-r border-sidebar-border bg-sidebar pt-[env(safe-area-inset-top,0px)] shadow-2xl lg:hidden"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Instant Top Navigation Progress Bar */}
        <AnimatePresence>
          {isNavigating && (
            <motion.div
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: 0.82, opacity: 1 }}
              exit={{ scaleX: 1, opacity: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "0% 50%" }}
              className="fixed inset-x-0 top-0 z-50 h-[3px] bg-primary shadow-sm shadow-primary/40 print:hidden"
            />
          )}
        </AnimatePresence>

        <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-border bg-background/92 px-3 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl sm:px-6 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-foreground active:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
            <span className="truncate text-[16px] font-bold tracking-[-0.015em] text-foreground">
              {currentPortal.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <NotificationBell />
            <ThemeToggle />
            <LanguageSwitcher />
            {devPreview && (
              <span className="hidden items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Dev mode
              </span>
            )}
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              {user.email}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 py-5 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:px-8 lg:pb-8">
          {children}
        </main>

        {/* Native-style Mobile Bottom Tab Bar */}
        <nav
          aria-label="Bottom navigation"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/92 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_24px_-12px_rgba(21,36,20,0.16)] backdrop-blur-xl lg:hidden print:hidden"
        >
          <div className="mx-auto flex h-16 max-w-lg items-stretch justify-around px-1">
            {mobileTabItems.map((item) => {
              const Icon = ICONS[item.icon];
              const active = !item.href.includes("#") && effectivePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (item.href !== pathname) {
                      setPendingHref(item.href);
                    }
                  }}
                  className={cn(
                    "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors active:scale-95",
                    active
                      ? "text-primary"
                      : "text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                      active && "bg-primary/12"
                    )}
                  >
                    <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.7} />
                  </span>
                  <span className={cn("max-w-full truncate text-[11.5px] leading-none", active ? "font-bold" : "font-semibold")}>
                    {t(item.label)}
                  </span>
                </Link>
              );
            })}
            {hasMoreTab && (
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors active:scale-95",
                  mobileOpen ? "text-primary" : "text-muted-foreground"
                )}
              >
                <span className="flex h-7 w-12 items-center justify-center rounded-full">
                  <Menu className="h-[19px] w-[19px]" strokeWidth={1.75} />
                </span>
                <span className="max-w-full truncate text-[10.5px] font-medium leading-none">
                  {locale === "bn" ? "আরও" : "More"}
                </span>
              </button>
            )}
          </div>
        </nav>
      </div>
    </div>
  );
}
