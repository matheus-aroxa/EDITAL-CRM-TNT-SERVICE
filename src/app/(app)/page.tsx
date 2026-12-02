import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession } from "@/lib/auth";
import { money, dateTime, date } from "@/lib/format";
import { PageHeader, Card, Stat, Badge, Empty, stageTone, priorityTone, ticketTone } from "@/components/ui";

const OPEN_STAGES = ["NEW", "QUALIFIED", "INSPECTION", "DATA_COLLECTION", "PROPOSAL", "NEGOTIATION"] as const;

// Painel inicial (Fase 1): oportunidades ativas, atividades planejadas, pedidos em andamento, prazos e indicadores
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ mine?: string }> }) {
  const s = await requireSession();
  const mine = (await searchParams).mine === "1";
  const { t, locale } = await getDict();
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 86400000);
  const in30 = new Date(now.getTime() + 30 * 86400000);
  const ownerFilter = mine ? { ownerId: s.userId } : {};
  const assigneeFilter = mine ? { assignedToId: s.userId } : {};

  const [openOpps, byStage, won, lost, planned, upcoming, openTickets, deadlines30, overdue, recentOpps, tickets] = await Promise.all([
    db.opportunity.aggregate({ where: { stage: { in: [...OPEN_STAGES] }, ...ownerFilter }, _count: true, _sum: { estimatedValue: true } }),
    db.opportunity.groupBy({ by: ["stage"], where: { stage: { in: [...OPEN_STAGES] }, ...ownerFilter }, _count: true, _sum: { estimatedValue: true } }),
    db.opportunity.count({ where: { stage: "WON", ...ownerFilter } }),
    db.opportunity.count({ where: { stage: "LOST", ...ownerFilter } }),
    db.activity.count({ where: { status: "PLANNED", startAt: { gte: now, lte: in7 }, ...assigneeFilter } }),
    db.activity.findMany({ where: { status: "PLANNED", startAt: { gte: new Date(now.getTime() - 86400000) }, ...assigneeFilter }, orderBy: { startAt: "asc" }, take: 7, include: { account: { select: { name: true } }, assignedTo: { select: { name: true } } } }),
    db.ticket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS", "WAITING"] }, ...assigneeFilter } }),
    db.deadline.findMany({ where: { done: false, dueDate: { lte: in30 }, ...assigneeFilter }, orderBy: { dueDate: "asc" }, take: 8, include: { account: { select: { name: true } } } }),
    db.deadline.count({ where: { done: false, dueDate: { lt: now }, ...assigneeFilter } }),
    db.opportunity.findMany({ where: { stage: { in: [...OPEN_STAGES] }, ...ownerFilter }, orderBy: { updatedAt: "desc" }, take: 6, include: { account: { select: { name: true } } } }),
    db.ticket.findMany({ where: { status: { in: ["OPEN", "IN_PROGRESS", "WAITING"] }, ...assigneeFilter }, orderBy: [{ priority: "desc" }, { createdAt: "asc" }], take: 5, include: { account: { select: { name: true } } } }),
  ]);

  const conv = won + lost > 0 ? Math.round((won / (won + lost)) * 100) : null;
  const maxStage = Math.max(1, ...byStage.map((b) => b._count));

  return (
    <>
      <PageHeader title={t.dashboard.title} subtitle={dateTime(now)}>
        <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-sm">
          <Link href="/" className={`rounded px-3 py-1 ${!mine ? "bg-brand-600 text-white" : "text-slate-600"}`}>{t.app.all}</Link>
          <Link href="/?mine=1" className={`rounded px-3 py-1 ${mine ? "bg-brand-600 text-white" : "text-slate-600"}`}>{s.name}</Link>
        </div>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label={t.dashboard.activeOpps} value={openOpps._count} />
        <Stat label={t.dashboard.pipelineValue} value={money(openOpps._sum.estimatedValue ?? 0, locale)} />
        <Stat label={t.dashboard.conversionRate} value={conv === null ? "—" : `${conv}%`} hint={`${won} ${t.reports.won.toLowerCase()} / ${lost} ${t.reports.lost.toLowerCase()}`} />
        <Stat label={t.dashboard.plannedActivities} value={planned} />
        <Stat label={t.dashboard.openTickets} value={openTickets} />
        <Stat label={t.dashboard.overdueDeadlines} value={overdue} tone={overdue ? "red" : "default"} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title={t.reports.pipelineByStage} actions={<Link href="/pipeline" className="text-xs link">{t.nav.pipeline}</Link>}>
          <ul className="space-y-2.5">
            {OPEN_STAGES.map((st) => {
              const b = byStage.find((x) => x.stage === st);
              const n = b?._count ?? 0;
              return (
                <li key={st} className="text-sm">
                  <div className="mb-1 flex justify-between"><span>{t.stage[st]}</span><span className="text-slate-500">{n} · {money(b?._sum.estimatedValue ?? 0, locale)}</span></div>
                  <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(n / maxStage) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title={t.dashboard.myAgenda} actions={<Link href="/agenda" className="text-xs link">{t.nav.agenda}</Link>}>
          {upcoming.length === 0 ? <Empty>{t.app.noData}</Empty> : (
            <ul className="space-y-2.5 text-sm">
              {upcoming.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <div className="w-14 shrink-0 text-center">
                    <div className="text-xs uppercase text-slate-400">{new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "it-IT", { weekday: "short" }).format(a.startAt)}</div>
                    <div className="font-semibold">{date(a.startAt).slice(0, 5)}</div>
                  </div>
                  <div className="min-w-0">
                    <Link href={`/agenda/${a.id}`} className="block truncate link">{a.title}</Link>
                    <div className="truncate text-xs text-slate-500">{t.activityType[a.type]} · {a.startAt.toTimeString().slice(0, 5)} · {a.account?.name ?? "—"} · {a.assignedTo?.name ?? "—"}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={t.deadline.title} actions={<Link href="/deadlines" className="text-xs link">{t.app.view}</Link>}>
          {deadlines30.length === 0 ? <Empty>{t.app.noData}</Empty> : (
            <ul className="space-y-2 text-sm">
              {deadlines30.map((d) => (
                <li key={d.id} className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate">{d.title}</div>
                    <div className="truncate text-xs text-slate-500">{t.deadlineType[d.type]} · {d.account?.name ?? "—"}</div>
                  </div>
                  <Badge tone={d.dueDate < now ? "red" : "amber"}>{date(d.dueDate)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={t.dashboard.recentOpps} className="lg:col-span-2" bodyClass="p-0">
          {recentOpps.length === 0 ? <Empty>{t.app.noData}</Empty> : (
            <table className="table">
              <tbody>
                {recentOpps.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/opportunities/${o.id}`} className="link">#{o.code} {o.title}</Link><div className="text-xs text-slate-400">{o.account.name}</div></td>
                    <td><Badge tone={stageTone[o.stage]}>{t.stage[o.stage]}</Badge></td>
                    <td><Badge tone={priorityTone[o.priority]}>{t.priority[o.priority]}</Badge></td>
                    <td className="text-right">{money(o.estimatedValue, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title={t.dashboard.openTickets} actions={<Link href="/tickets" className="text-xs link">{t.app.view}</Link>}>
          {tickets.length === 0 ? <Empty>{t.app.noData}</Empty> : (
            <ul className="space-y-2 text-sm">
              {tickets.map((k) => (
                <li key={k.id}>
                  <Link href={`/tickets/${k.id}`} className="link">#{k.code} {k.title}</Link>
                  <div className="flex gap-1 text-xs"><span className="text-slate-500">{k.account.name}</span> <Badge tone={ticketTone[k.status]}>{t.ticketStatus[k.status]}</Badge> <Badge tone={priorityTone[k.priority]}>{t.priority[k.priority]}</Badge></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
