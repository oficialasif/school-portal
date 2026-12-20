import Link from "next/link";
import { ArrowRight, Building2, Palette, Settings } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { ensureSiteConfig } from "@/lib/db/context";
import { requirePageRole } from "@/lib/auth/session";
import { StatCard } from "@/components/shared/stat-card";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requirePageRole(["ADMIN"], { notFoundOnForbidden: true });

  const [config, schoolCount, principalCount, sysAuditLogs] = await Promise.all([
    ensureSiteConfig(),
    prisma.school.count(),
    prisma.user.count({ where: { role: "PRINCIPAL" } }),
    prisma.auditLog.findMany({
      where: { entityType: "SiteConfig" },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const quickCards = [
    {
      title: "Schools & Principals",
      description: "Onboard schools by EIIN & location and issue one-time credentials.",
      href: "/admin/schools",
      icon: Building2,
    },
    {
      title: "Themes",
      description: "Choose global presets and customize each portal's theme separately.",
      href: "/admin/themes",
      icon: Palette,
    },
    {
      title: "Settings",
      description: "Update site name, version, feature switches, and maintenance notice.",
      href: "/admin/settings",
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">
          Platform overview
        </h1>
        <span className="font-mono text-[12px] text-muted-foreground">
          System &amp; customization only
        </span>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Status"
          value={config.maintenanceMode ? "Maintenance" : "Live"}
          meta="PostgreSQL connected"
        />
        <StatCard label="Schools" value={String(schoolCount)} meta="Tenant data hidden" />
        <StatCard label="Principals" value={String(principalCount)} meta="Credentials issued" />
        <StatCard label="Version" value={config.appVersion} meta={config.siteName} />
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {quickCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
            >
              <div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
                  <Icon className="h-4.5 w-4.5" strokeWidth={1.75} />
                </div>
                <h2 className="mt-4 text-[15px] font-semibold text-foreground">
                  {card.title}
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {card.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-primary">
                Open
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </section>

      <section id="audit" className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-semibold text-foreground">Platform audit log</h2>
        </div>
        {sysAuditLogs.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">
            No configuration changes recorded yet
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {sysAuditLogs.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between px-5 py-3 text-[13px]"
              >
                <span className="font-mono text-[12px] text-foreground">{log.action}</span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {log.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
