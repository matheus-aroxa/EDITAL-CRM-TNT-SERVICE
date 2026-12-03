import Link from "next/link";
import { Plus, ChevronLeft, ChevronRight, Download } from "lucide-react";
import clsx from "clsx";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { userOptions, enumOptions } from "@/lib/lookups";
import { dateTime } from "@/lib/format";
import { ACTIVITY_TYPES, ACTIVITY_STATUSES } from "@/lib/constants";
import { PageHeader, Badge, Empty, activityTone } from "@/components/ui";
import Select from "@/components/select";

const typeColor: Record<string, string> = {
  INSPECTION: "border-violet-400 bg-violet-50", INTERVENTION: "border-orange-400 bg-orange-50", CHECK: "border-sky-400 bg-sky-50", SUPPORT: "border-red-400 bg-red-50",
  MEETING: "border-brand-500 bg-brand-50", CALL: "border-slate-400 bg-slate-50", FOLLOW_UP: "border-amber-400 bg-amber-50", OTHER: "border-slate-300 bg-white",
};

function monday(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

// Agenda operacional (Fase 3): vistorias, intervenções, verificações, assistência e atividades programadas
export default async function AgendaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await requireSession();
  const { t, locale } = await getDict();
  const view = sp.view === "list" ? "list" : "week";
  const offset = Number(sp.w ?? 0) || 0;
  const start = monday(new Date());
  start.setDate(start.getDate() + offset * 7);
  const end = new Date(start.getTime() + 7 * 86400000);

  const where: Prisma.ActivityWhereInput = {};
  if (sp.user) where.assignedToId = sp.user;
  if (sp.type) where.type = sp.type as Prisma.ActivityWhereInput["type"];
  if (sp.status) where.status = sp.status as Prisma.ActivityWhereInput["status"];
  if (view === "week") where.startAt = { gte: start, lt: end };
  else if (!sp.status) where.status = "PLANNED";

  const [rows, users] = await Promise.all([
    db.activity.findMany({ where, orderBy: { startAt: "asc" }, take: 300, include: { account: { select: { id: true, name: true } }, site: { select: { name: true } }, assignedTo: { select: { name: true } } } }),
    userOptions(),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * 86400000));
  const dayFmt = new Intl.DateTimeFormat("it-IT", { weekday: "short", day: "2-digit", month: "2-digit" });
  const today = new Date().toDateString();
  const keep = (extra: Record<string, string | number>) => "?" + new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) as Record<string, string>), ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])) }).toString();

  return (
    <>
      <PageHeader title={t.activity.title} subtitle={view === "week" ? `${dayFmt.format(days[0])} – ${dayFmt.format(days[6])}` : undefined}>
        <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-sm">
          <Link href={keep({ view: "week" })} className={clsx("rounded px-3 py-1", view === "week" ? "bg-brand-600 text-white" : "text-slate-600")}>{t.activity.week}</Link>
          <Link href={keep({ view: "list" })} className={clsx("rounded px-3 py-1", view === "list" ? "bg-brand-600 text-white" : "text-slate-600")}>{t.activity.list}</Link>
        </div>
        <a href="/api/export/activities" className="btn-secondary"><Download size={15} /> CSV</a>
        {canWrite(s.role, "activities") && <Link href="/agenda/new" className="btn-primary"><Plus size={15} /> {t.activity.new}</Link>}
      </PageHeader>

      <form className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <input type="hidden" name="view" value={view} />
        {view === "week" && (
          <div className="mr-2 flex items-center gap-1">
            <Link href={keep({ w: offset - 1 })} className="btn-secondary px-2"><ChevronLeft size={15} /></Link>
            <Link href={keep({ w: 0 })} className="btn-secondary">{t.activity.today}</Link>
            <Link href={keep({ w: offset + 1 })} className="btn-secondary px-2"><ChevronRight size={15} /></Link>
            <input type="hidden" name="w" value={offset} />
          </div>
        )}
        <div className="w-48"><Select name="user" defaultValue={sp.user} emptyLabel={`${t.activity.assignedTo}: ${t.app.all}`} options={users} /></div>
        <div className="w-44"><Select name="type" defaultValue={sp.type} emptyLabel={`${t.activity.type}: ${t.app.all}`} options={enumOptions(ACTIVITY_TYPES, t.activityType)} /></div>
        <div className="w-44"><Select name="status" defaultValue={sp.status} emptyLabel={`${t.activity.status}: ${t.app.all}`} options={enumOptions(ACTIVITY_STATUSES, t.activityStatus)} /></div>
        <button className="btn-secondary">{t.app.filter}</button>
      </form>

      {view === "week" ? (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
          {days.map((d) => {
            const items = rows.filter((a) => a.startAt.toDateString() === d.toDateString());
            const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
            return (
              <div key={d.toISOString()} className={clsx("card p-2 md:min-h-[420px]", d.toDateString() === today && "border-brand-200 bg-brand-50/40")}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className={clsx("text-xs font-semibold capitalize", d.getDay() === 0 || d.getDay() === 6 ? "text-slate-400" : "text-slate-600")}>{dayFmt.format(d)}</span>
                  {canWrite(s.role, "activities") && <Link href={`/agenda/new?date=${iso}`} className="text-slate-400 hover:text-brand-600"><Plus size={14} /></Link>}
                </div>
                <div className="space-y-1.5">
                  {items.map((a) => (
                    <Link key={a.id} href={`/agenda/${a.id}`} className={clsx("block rounded border-l-4 px-2 py-1.5 text-xs hover:shadow-sm", typeColor[a.type], a.status !== "PLANNED" && "opacity-60", a.status === "CANCELLED" && "line-through")}>
                      <div className="font-semibold text-slate-700">{a.startAt.toTimeString().slice(0, 5)} · {t.activityType[a.type]}</div>
                      <div className="text-slate-800">{a.title}</div>
                      {a.assignedTo && <div className="text-slate-500">{a.assignedTo.name}</div>}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>{t.activity.startAt}</th><th>{t.activity.name}</th><th>{t.activity.type}</th><th>{t.opportunity.account}</th><th>{t.opportunity.site}</th><th>{t.activity.assignedTo}</th><th>{t.activity.status}</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap">{dateTime(a.startAt)}</td>
                  <td><Link href={`/agenda/${a.id}`} className="link">{a.title}</Link></td>
                  <td>{t.activityType[a.type]}</td>
                  <td>{a.account ? <Link href={`/accounts/${a.account.id}`} className="hover:underline">{a.account.name}</Link> : "—"}</td>
                  <td>{a.site?.name ?? "—"}</td>
                  <td>{a.assignedTo?.name ?? "—"}</td>
                  <td><Badge tone={activityTone[a.status]}>{t.activityStatus[a.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>{t.app.noData}</Empty>}
        </div>
      )}
    </>
  );
}
