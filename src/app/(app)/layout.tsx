import Link from "next/link";
import {
  LayoutDashboard, Users, Inbox, KanbanSquare, CalendarDays, Wrench, AlarmClock, FileText,
  BarChart3, Settings, Bell, LogOut, ShieldCheck,
} from "lucide-react";
import NavLink from "@/components/nav-link";
import { requireSession } from "@/lib/auth";
import { getDict } from "@/i18n";
import { db } from "@/lib/db";
import { logout, setLocale } from "@/actions/auth";
import { generateDeadlineNotifications } from "@/lib/notifications";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const { t, locale } = await getDict();
  // Gera avisos de prazos próximos a cada navegação (leve: só processa prazos ainda não notificados)
  await generateDeadlineNotifications();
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

  return (
    <div className="flex min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 flex w-56 flex-col bg-brand-900 p-3">
        <Link href="/" className="mb-5 flex items-center gap-2 px-2 pt-1">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500 text-sm font-bold text-white">C</span>
          <span className="text-sm font-semibold leading-tight text-white">{t.app.name}</span>
        </Link>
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
        <div className="mt-3 border-t border-white/10 pt-3 text-xs text-brand-100">
          <div className="mb-2 px-1">
            <div className="font-medium text-white">{session.name}</div>
            <div>{t.roles[session.role]}</div>
          </div>
          <form action={setLocale} className="mb-2 flex gap-1 px-1">
            {(["it", "pt"] as const).map((l) => (
              <button
                key={l}
                name="locale"
                value={l}
                className={`rounded px-2 py-0.5 uppercase ${locale === l ? "bg-white text-brand-900" : "bg-white/10 text-white hover:bg-white/20"}`}
              >
                {l}
              </button>
            ))}
          </form>
          <form action={logout}>
            <button className="flex w-full items-center gap-2 rounded px-1 py-1 hover:bg-white/10 hover:text-white">
              <LogOut size={14} /> {t.app.logout}
            </button>
          </form>
        </div>
      </aside>
      <div className="ml-56 flex-1 print:ml-0">
        <header className="no-print sticky top-0 z-10 flex h-12 items-center justify-end gap-3 border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <form action="/search" className="mr-auto w-72">
            <input name="q" placeholder={`${t.app.search}...`} className="input" />
          </form>
          <Link href="/notifications" className="relative rounded-md p-1.5 text-slate-600 hover:bg-slate-100" title={t.nav.notifications}>
            <Bell size={18} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </Link>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
