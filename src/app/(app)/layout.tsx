import Link from "next/link";
import {
  LayoutDashboard, Users, Inbox, KanbanSquare, CalendarDays, Wrench, AlarmClock, FileText,
  BarChart3, Settings, Bell, LogOut, ShieldCheck,
} from "lucide-react";
import NavLink from "@/components/nav-link";
import MobileMenu from "@/components/mobile-menu";
import { BrandLogo, TricolorWave } from "@/components/brand";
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

  const nav = [
    { href: "/", icon: LayoutDashboard, label: t.nav.dashboard },
    { href: "/accounts", icon: Users, label: t.nav.accounts },
    { href: "/opportunities", icon: Inbox, label: t.nav.opportunities },
    { href: "/pipeline", icon: KanbanSquare, label: t.nav.pipeline },
    { href: "/agenda", icon: CalendarDays, label: t.nav.agenda },
    { href: "/tickets", icon: Wrench, label: t.nav.tickets },
    { href: "/deadlines", icon: AlarmClock, label: t.nav.deadlines },
    { href: "/documents", icon: FileText, label: t.nav.documents },
    { href: "/reports", icon: BarChart3, label: t.nav.reports },
    { href: "/settings", icon: Settings, label: t.nav.settings },
  ];

  // Conteúdo do menu: o mesmo no desktop (barra fixa) e no celular (gaveta)
  const menu = (
    <>
      <Link href="/" className="mb-1 flex flex-col items-center gap-2 px-2 pt-1">
        <BrandLogo width={104} className="drop-shadow" />
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-100">CRM</span>
      </Link>
      <TricolorWave className="mb-4 w-full opacity-90" height={12} />
      <nav className="flex flex-1 flex-col gap-0.5">
        {nav.map((n) => (
          <NavLink key={n.href} href={n.href}>
            <n.icon size={16} /> {n.label}
          </NavLink>
        ))}
        {session.role === "ADMIN" && (
          <NavLink href="/audit">
            <ShieldCheck size={16} /> {t.nav.audit}
          </NavLink>
        )}
      </nav>
      <div className="mt-3 border-t border-white/15 pt-3 text-xs text-brand-100">
        <div className="mb-2 px-1">
          <div className="font-medium text-white">{session.name}</div>
          <div>{t.roles[session.role]}</div>
        </div>
        <form action={logout}>
          <button className="flex w-full items-center gap-2 rounded px-1 py-1 hover:bg-white/10 hover:text-white">
            <LogOut size={14} /> {t.app.logout}
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="brand-gradient no-print fixed inset-y-0 left-0 hidden w-60 flex-col overflow-y-auto p-3 lg:flex">{menu}</aside>
      <div className="min-w-0 flex-1 lg:ml-60 print:ml-0">
        <header className="no-print sticky top-0 z-10 flex h-12 items-center gap-3 border-b border-slate-200 bg-white px-4 max-lg:border-0 max-lg:bg-[linear-gradient(160deg,#3d16d8_0%,#1f0ca3_45%,#0b0870_100%)] lg:px-6">
          {/* no celular o cabeçalho ganha a cor da marca e o botão do menu */}
          <div className="flex items-center gap-2 lg:hidden">
            <MobileMenu label={t.app.menu}>{menu}</MobileMenu>
            <BrandLogo width={44} />
          </div>
          <Link href="/notifications" className="relative ml-auto rounded-md p-1.5 text-slate-600 hover:bg-slate-100 max-lg:text-white max-lg:hover:bg-white/10" title={t.nav.notifications}>
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-it-red px-1 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </Link>
        </header>
        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
