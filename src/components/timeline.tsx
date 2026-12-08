// Linha do tempo: junta, em ordem cronológica, tudo o que aconteceu com um cliente ou oportunidade.
// É o "dossiê digital" pedido nas Fases 3 e 4.
import Link from "next/link";
import { CalendarDays, StickyNote, Mail, FileText, Receipt, Wrench, ArrowRightLeft, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { dateTime, money } from "@/lib/format";
import { Empty } from "./ui";

type Item = { at: Date; icon: React.ElementType; color: string; title: React.ReactNode; body?: React.ReactNode; who?: string | null };

export default async function Timeline({ accountId, opportunityId }: { accountId?: string; opportunityId?: string }) {
  const { t, locale } = await getDict();
  const byAcc = accountId ? { accountId } : { opportunityId };
  const [activities, notes, comms, docs, quotes, tickets, stages, users] = await Promise.all([
    db.activity.findMany({ where: byAcc, include: { assignedTo: { select: { name: true } } } }),
    db.note.findMany({ where: byAcc, include: { author: { select: { name: true } } } }),
    db.communication.findMany({ where: byAcc, include: { user: { select: { name: true } } } }),
    db.document.findMany({ where: byAcc, select: { id: true, name: true, category: true, createdAt: true, uploadedBy: { select: { name: true } } } }),
    db.quote.findMany({ where: accountId ? { opportunity: { accountId } } : { opportunityId }, include: { opportunity: { select: { title: true } }, createdBy: { select: { name: true } } } }),
    accountId ? db.ticket.findMany({ where: { accountId } }) : Promise.resolve([]),
    db.stageHistory.findMany({ where: accountId ? { opportunity: { accountId } } : { opportunityId }, include: { opportunity: { select: { id: true, title: true } } } }),
    db.user.findMany({ select: { id: true, name: true } }),
  ]);
  const userName = new Map(users.map((u) => [u.id, u.name]));

  const items: Item[] = [
    ...activities.map((a) => ({ at: a.startAt, icon: CalendarDays, color: "bg-sky-100 text-sky-700", who: a.assignedTo?.name, title: <>{t.activityType[a.type]} · {a.title} <span className="text-xs text-slate-400">({t.activityStatus[a.status]})</span></>, body: a.outcome })),
    ...notes.map((n) => ({ at: n.createdAt, icon: StickyNote, color: "bg-amber-100 text-amber-700", who: n.author?.name, title: t.account.notes, body: n.body })),
    ...comms.map((c) => ({ at: c.at, icon: c.type === "CALL" ? Phone : Mail, color: "bg-violet-100 text-violet-700", who: c.user?.name, title: <>{t.communicationType[c.type]} {t.direction[c.direction].toLowerCase()} · {c.subject}</>, body: c.body })),
    ...docs.map((d) => ({ at: d.createdAt, icon: FileText, color: "bg-slate-100 text-slate-700", who: d.uploadedBy?.name, title: <>{t.docCategory[d.category]} · <a className="link" href={`/api/documents/${d.id}`}>{d.name}</a></> })),
    ...quotes.map((q) => ({ at: q.sentAt ?? q.createdAt, icon: Receipt, color: "bg-emerald-100 text-emerald-700", who: q.createdBy?.name, title: <><Link className="link" href={`/quotes/${q.id}`}>{q.number} v{q.version}</Link> · {money(q.total, locale)} · {t.quoteStatus[q.status]}</>, body: q.opportunity.title })),
    ...tickets.map((k) => ({ at: k.createdAt, icon: Wrench, color: "bg-red-100 text-red-700", title: <><Link className="link" href={`/tickets/${k.id}`}>#{k.code} {k.title}</Link> · {t.ticketStatus[k.status]}</>, body: k.resolution })),
    ...stages.map((h) => ({ at: h.changedAt, icon: ArrowRightLeft, color: "bg-brand-100 text-brand-700", who: h.changedById ? userName.get(h.changedById) : null, title: <>{accountId && <><Link className="link" href={`/opportunities/${h.opportunity.id}`}>{h.opportunity.title}</Link> · </>}{h.fromStage ? `${t.stage[h.fromStage]} → ` : ""}{t.stage[h.toStage]}</> })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  if (!items.length) return <Empty>{t.app.noData}</Empty>;
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-6">
      {items.map((it, i) => (
        <li key={i} className="relative">
          <span className={`absolute -left-[35px] flex h-6 w-6 items-center justify-center rounded-full ${it.color}`}>
            <it.icon size={13} />
          </span>
          <div className="text-sm text-slate-800">{it.title}</div>
          {it.body && <div className="mt-0.5 whitespace-pre-line text-sm text-slate-500">{it.body}</div>}
          <div className="mt-0.5 text-xs text-slate-400">{dateTime(it.at)}{it.who ? ` · ${it.who}` : ""}</div>
        </li>
      ))}
    </ol>
  );
}
