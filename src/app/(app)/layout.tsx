import Link from "next/link";
import {
  LayoutDashboard, Users, Inbox, KanbanSquare, CalendarDays, Wrench, AlarmClock, FileText,
  BarChart3, Settings, Bell, LogOut, ShieldCheck,
} from "lucide-react";
import NavLink from "@/components/nav-link";
import MobileMenu from "@/components/mobile-menu";
import { BrandLockup, BrandLogo } from "@/components/brand";
import { requireSession } from "@/lib/auth";
import { getDict } from "@/i18n";
import { db } from "@/lib/db";
import { logout } from "@/actions/auth";
import { generateDeadlineNotifications, generateQuoteFollowUps } from "@/lib/notifications";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const { t } = await getDict();
  // Avisos de prazos (5.3) e de follow-up de orçamento (3.8) são gerados quando o sistema é usado (5.5)
  await Promise.all([generateDeadlineNotifications(), generateQuoteFollowUps()]);
  const unread = await db.notification.count({ where: { userId: session.userId, read: false } });
  const initials = session.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  // Menu agrupado por área de trabalho: ajuda a encontrar as telas pelo que se está fazendo
  const groups = [
    { label: null, items: [{ href: "/", icon: LayoutDashboard, label: t.nav.dashboard }] },
    {
      label: t.nav.groupSales,
      items: [
        { href: "/accounts", icon: Users, label: t.nav.accounts },
        { href: "/opportunities", icon: Inbox, label: t.nav.opportunities },
        { href: "/pipeline", icon: KanbanSquare, label: t.nav.pipeline },
      ],
    },
    {
      label: t.nav.groupOps,
      items: [
        { href: "/agenda", icon: CalendarDays, label: t.nav.agenda },
        { href: "/tickets", icon: Wrench, label: t.nav.tickets },
        { href: "/deadlines", icon: AlarmClock, label: t.nav.deadlines },
      ],
    },
    {
      label: t.nav.groupArchive,
      items: [
        { href: "/documents", icon: FileText, label: t.nav.documents },
        { href: "/reports", icon: BarChart3, label: t.nav.reports },
      ],
    },
    {
      label: t.nav.groupSystem,
      items: [
        { href: "/settings", icon: Settings, label: t.nav.settings },
        ...(session.role === "ADMIN" ? [{ href: "/audit", icon: ShieldCheck, label: t.nav.audit }] : []),
      ],
    },
  ];

  // Conteúdo do menu: o mesmo no desktop (barra fixa) e no celular (gaveta)
  const menu = (
    <>
      <Link href="/" className="mb-6 block px-1">
        <BrandLockup />
      </Link>
      <nav className="flex flex-1 flex-col gap-5">
        {groups.map((g, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            {g.label && <div className="mb-1 px-3 text-xs font-semibold text-slate-400">{g.label}</div>}
            {g.items.map((n) => (
              <NavLink key={n.href} href={n.href}>
                <n.icon size={17} strokeWidth={1.8} /> {n.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-6 flex items-center gap-3 border-t border-line px-1 pt-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{initials}</span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-semibold text-ink">{session.name}</div>
          <div className="text-xs text-slate-500">{t.roles[session.role]}</div>
        </div>
        <form action={logout}>
          <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink" title={t.app.logout} aria-label={t.app.logout}>
            <LogOut size={16} />
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-64 flex-col overflow-y-auto border-r border-line bg-white px-3 py-5 lg:flex">{menu}</aside>
      <div className="min-w-0 flex-1 lg:ml-64 print:ml-0">
        <header className="no-print sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <MobileMenu label={t.app.menu}>{menu}</MobileMenu>
            <BrandLogo width={36} className="rounded" />
          </div>
          <Link href="/notifications" className="relative ml-auto rounded-lg p-2 text-slate-500 hover:bg-white hover:text-ink" title={t.nav.notifications} aria-label={t.nav.notifications}>
            <Bell size={19} strokeWidth={1.8} />
            {unread > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-it-red px-1 text-[10px] font-bold text-white ring-2 ring-canvas">
                {unread}
              </span>
            )}
          </Link>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
