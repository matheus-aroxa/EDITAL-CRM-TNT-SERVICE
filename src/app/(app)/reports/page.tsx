import PrintButton from "@/app/quotes/[id]/print/print-button";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession } from "@/lib/auth";
import { money, toDateInput } from "@/lib/format";
import { OPEN_STAGES, STAGES, ACTIVITY_TYPES, TICKET_STATUSES, TICKET_TYPES, QUOTE_STATUSES } from "@/lib/constants";
import { lookupLabel } from "@/lib/lookups";
import { PageHeader, Card, Stat } from "@/components/ui";

function Bars({ rows, format }: { rows: { label: string; value: number; extra?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="mb-0.5 flex justify-between gap-2"><span className="truncate">{r.label}</span><span className="shrink-0 text-slate-500">{format ? format(r.value) : r.value}{r.extra ? ` · ${r.extra}` : ""}</span></div>
          <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const fmtDays = (n: number | null) => (n === null ? "—" : n.toFixed(1));

// Relatórios (Fase 5): funil, conversões, orçamentos, atividades abertas, tempos de atendimento, prazos e pós-venda
export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams;
  await requireSession();
  const { t, locale } = await getDict();
  const to = sp.to ? new Date(`${sp.to}T23:59:59`) : new Date();
  const from = sp.from ? new Date(`${sp.from}T00:00:00`) : new Date(to.getTime() - 365 * 86400000);
  const inPeriod = { gte: from, lte: to };
  const now = new Date();

  const [openByStage, createdOpps, closedOpps, quotes, openActivities, overdueActivities, history, deadlinesOpen, deadlinesOverdue, deadlinesDone, ticketsPeriod, ticketsOpen, users] = await Promise.all([
    db.opportunity.groupBy({ by: ["stage"], where: { stage: { in: [...OPEN_STAGES] } }, _count: true, _sum: { estimatedValue: true } }),
    db.opportunity.findMany({ where: { createdAt: inPeriod }, select: { id: true, createdAt: true, categoryId: true, category: true, account: { select: { channel: true } } } }),
    db.opportunity.findMany({ where: { closedAt: inPeriod, stage: { in: ["WON", "LOST"] } }, select: { stage: true, estimatedValue: true, createdAt: true, closedAt: true, lostReason: true } }),
    db.quote.findMany({ where: { createdAt: inPeriod }, select: { status: true, total: true, version: true } }),
    db.activity.groupBy({ by: ["type"], where: { status: "PLANNED" }, _count: true }),
    db.activity.count({ where: { status: "PLANNED", startAt: { lt: now } } }),
    db.stageHistory.findMany({ where: { changedAt: { gte: new Date(from.getTime() - 180 * 86400000), lte: to } }, orderBy: [{ opportunityId: "asc" }, { changedAt: "asc" }] }),
    db.deadline.count({ where: { done: false, dueDate: { gte: now, lte: new Date(now.getTime() + 30 * 86400000) } } }),
    db.deadline.count({ where: { done: false, dueDate: { lt: now } } }),
    db.deadline.count({ where: { done: true, doneAt: inPeriod } }),
    db.ticket.findMany({ where: { createdAt: inPeriod }, select: { type: true, status: true, createdAt: true, resolvedAt: true } }),
    db.ticket.groupBy({ by: ["status"], _count: true }),
    db.user.findMany({ select: { id: true, name: true, activities: { where: { status: "PLANNED" }, select: { id: true } } } }),
  ]);

  // conversões
  const won = closedOpps.filter((o) => o.stage === "WON");
  const lost = closedOpps.filter((o) => o.stage === "LOST");
  const rate = won.length + lost.length ? Math.round((won.length / (won.length + lost.length)) * 100) : null;
  const daysToClose = avg(won.map((o) => (o.closedAt!.getTime() - o.createdAt.getTime()) / 86400000));

  // tempo médio em cada fase: diferença entre a entrada na fase e a mudança seguinte
  const perStage: Record<string, number[]> = {};
  for (let i = 0; i < history.length - 1; i++) {
    const a = history[i], b = history[i + 1];
    if (a.opportunityId !== b.opportunityId) continue;
    if (b.changedAt < from) continue;
    (perStage[a.toStage] ??= []).push((b.changedAt.getTime() - a.changedAt.getTime()) / 86400000);
  }

  // pedidos por mês
  const months: { key: string; label: string; created: number; won: number }[] = [];
  const cur = new Date(from.getFullYear(), from.getMonth(), 1);
  while (cur <= to) {
    const key = `${cur.getFullYear()}-${cur.getMonth()}`;
    months.push({ key, label: new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "it-IT", { month: "short", year: "2-digit" }).format(cur), created: 0, won: 0 });
    cur.setMonth(cur.getMonth() + 1);
  }
  for (const o of createdOpps) { const m = months.find((x) => x.key === `${o.createdAt.getFullYear()}-${o.createdAt.getMonth()}`); if (m) m.created++; }
  for (const o of won) { const m = months.find((x) => x.key === `${o.closedAt!.getFullYear()}-${o.closedAt!.getMonth()}`); if (m) m.won++; }
  const maxMonth = Math.max(1, ...months.map((m) => m.created));

  const count = <T,>(xs: T[], key: (x: T) => string | null | undefined) => xs.reduce<Record<string, number>>((acc, x) => { const k = key(x) ?? "—"; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
  const byCategory = count(createdOpps, (o) => lookupLabel(o.category, locale));
  const byChannel = count(createdOpps, (o) => lookupLabel(o.account.channel, locale));
  const quotesByStatus = QUOTE_STATUSES.map((s) => ({ label: t.quoteStatus[s], value: quotes.filter((q) => q.status === s).length }));
  const quotesValue = quotes.filter((q) => q.status !== "SUPERSEDED").reduce((s, q) => s + Number(q.total), 0);
  const resolution = avg(ticketsPeriod.filter((k) => k.resolvedAt).map((k) => (k.resolvedAt!.getTime() - k.createdAt.getTime()) / 86400000));

  return (
    <>
      <PageHeader title={t.reports.title} subtitle={`${t.reports.period}: ${from.toLocaleDateString("it-IT")} – ${to.toLocaleDateString("it-IT")}`}>
        <form className="flex items-end gap-2">
          <div><label className="label">{t.reports.from}</label><input type="date" name="from" defaultValue={toDateInput(from)} className="input" /></div>
          <div><label className="label">{t.reports.to}</label><input type="date" name="to" defaultValue={toDateInput(to)} className="input" /></div>
          <button className="btn-secondary">{t.app.filter}</button>
        </form>
        <PrintButton label="PDF" />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label={t.nav.opportunities} value={createdOpps.length} hint={t.reports.period} />
        <Stat label={t.reports.won} value={won.length} hint={money(won.reduce((s, o) => s + Number(o.estimatedValue ?? 0), 0), locale)} />
        <Stat label={t.reports.lost} value={lost.length} />
        <Stat label={t.dashboard.conversionRate} value={rate === null ? "—" : `${rate}%`} />
        <Stat label={t.reports.quotesIssued} value={quotes.length} hint={money(quotesValue, locale)} />
        <Stat label={t.reports.daysToClose} value={fmtDays(daysToClose)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title={t.reports.pipelineByStage}>
          <Bars rows={OPEN_STAGES.map((s) => { const b = openByStage.find((x) => x.stage === s); return { label: t.stage[s], value: b?._count ?? 0, extra: money(b?._sum.estimatedValue ?? 0, locale) }; })} />
        </Card>

        <Card title={`${t.reports.conversions} · ${t.nav.opportunities}`} className="lg:col-span-2">
          <div className="flex h-48 items-end gap-1.5">
            {months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-40 w-full items-end justify-center gap-0.5">
                  <div className="w-1/2 rounded-t bg-brand-200" style={{ height: `${(m.created / maxMonth) * 100}%` }} title={`${m.created}`} />
                  <div className="w-1/2 rounded-t bg-emerald-500" style={{ height: `${(m.won / maxMonth) * 100}%` }} title={`${m.won}`} />
                </div>
                <div className="text-[10px] text-slate-500">{m.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-brand-200" /> {t.nav.opportunities}</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> {t.reports.won}</span>
          </div>
        </Card>

        <Card title={`${t.nav.opportunities} · ${t.opportunity.category}`}><Bars rows={Object.entries(byCategory).map(([label, value]) => ({ label, value }))} /></Card>
        <Card title={`${t.nav.opportunities} · ${t.account.channel}`}><Bars rows={Object.entries(byChannel).map(([label, value]) => ({ label, value }))} /></Card>
        <Card title={t.reports.quotesIssued}><Bars rows={quotesByStatus} /></Card>

        <Card title={t.reports.handlingTimes}>
          <table className="table">
            <tbody>
              {STAGES.filter((s) => s !== "WON" && s !== "LOST").map((s) => (
                <tr key={s}><td>{t.stage[s]}</td><td className="text-right font-medium">{fmtDays(avg(perStage[s] ?? []))}</td><td className="text-right text-xs text-slate-400">n={perStage[s]?.length ?? 0}</td></tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title={t.reports.openActivities}>
          <Bars rows={ACTIVITY_TYPES.map((x) => ({ label: t.activityType[x], value: openActivities.find((a) => a.type === x)?._count ?? 0 })).filter((r) => r.value > 0)} />
          <div className="mt-4 border-t border-slate-100 pt-3">
            <Bars rows={users.map((u) => ({ label: u.name, value: u.activities.length })).filter((r) => r.value > 0)} />
          </div>
          <p className="mt-3 text-sm text-red-600">{t.deadline.overdue}: {overdueActivities}</p>
        </Card>

        <Card title={t.reports.deadlines}>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><div className="text-2xl font-semibold text-red-600">{deadlinesOverdue}</div><div className="text-xs text-slate-500">{t.deadline.overdue}</div></div>
            <div><div className="text-2xl font-semibold text-amber-600">{deadlinesOpen}</div><div className="text-xs text-slate-500">30 d</div></div>
            <div><div className="text-2xl font-semibold text-emerald-600">{deadlinesDone}</div><div className="text-xs text-slate-500">{t.deadline.done}</div></div>
          </div>
        </Card>

        <Card title={`${t.reports.tickets} · ${t.reports.byType}`}><Bars rows={TICKET_TYPES.map((x) => ({ label: t.ticketType[x], value: ticketsPeriod.filter((k) => k.type === x).length }))} /></Card>
        <Card title={`${t.reports.tickets} · ${t.reports.byStatus}`}>
          <Bars rows={TICKET_STATUSES.map((x) => ({ label: t.ticketStatus[x], value: ticketsOpen.find((k) => k.status === x)?._count ?? 0 }))} />
          <p className="mt-3 text-sm text-slate-600">{t.reports.avgResolution}: <b>{fmtDays(resolution)}</b></p>
        </Card>
        <Card title={`${t.reports.lost} · ${t.opportunity.lostReason}`}>
          <Bars rows={Object.entries(count(lost, (o) => o.lostReason)).map(([label, value]) => ({ label, value }))} format={(n) => String(n)} />
          {lost.length === 0 && <p className="text-sm text-slate-400">{t.app.noData}</p>}
        </Card>
      </div>
    </>
  );
}
