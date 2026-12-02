import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { dateTime, date } from "@/lib/format";
import { TICKET_STATUSES } from "@/lib/constants";
import { setTicketStatus, deleteTicket } from "@/actions/tickets";
import { PageHeader, Card, Badge, Info, Empty, ticketTone, priorityTone, activityTone } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";
import DocumentsPanel from "@/components/documents-panel";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireSession();
  const { t } = await getDict();
  const k = await db.ticket.findUnique({ where: { id }, include: { account: true, site: true, asset: true, assignedTo: true, activities: { orderBy: { startAt: "desc" }, include: { assignedTo: { select: { name: true } } } } } });
  if (!k) notFound();
  const can = canWrite(s.role, "tickets");
  const days = Math.floor(((k.resolvedAt ?? new Date()).getTime() - k.createdAt.getTime()) / 86400000);

  return (
    <>
      <PageHeader
        title={<span className="flex items-center gap-2"><span className="text-slate-400">#{k.code}</span> {k.title}</span>}
        subtitle={<><Link href={`/accounts/${k.accountId}`} className="link">{k.account.name}</Link> · {t.ticketType[k.type]} · <Badge tone={ticketTone[k.status]}>{t.ticketStatus[k.status]}</Badge> <Badge tone={priorityTone[k.priority]}>{t.priority[k.priority]}</Badge> · {days} d</>}
      >
        {can && <Link href={`/tickets/${k.id}/edit`} className="btn-secondary"><Pencil size={15} /> {t.app.edit}</Link>}
        {can && <form action={deleteTicket.bind(null, k.id)}><ConfirmButton message={t.app.confirmDelete}><Trash2 size={15} /></ConfirmButton></form>}
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title={t.app.details}>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Info label={t.opportunity.site}>{k.site?.name}</Info>
              <Info label={t.ticket.asset}>{k.asset && <>{k.asset.name}{k.asset.warrantyUntil && <div className={`text-xs ${k.asset.warrantyUntil > new Date() ? "text-emerald-600" : "text-red-600"}`}>{t.asset.warrantyUntil}: {date(k.asset.warrantyUntil)}</div>}</>}</Info>
              <Info label={t.activity.assignedTo}>{k.assignedTo?.name}</Info>
              <Info label={t.document.date}>{dateTime(k.createdAt)}</Info>
            </dl>
            {k.description && <p className="mt-3 whitespace-pre-line rounded bg-slate-50 p-2 text-sm">{k.description}</p>}
            {k.resolution && <div className="mt-3 rounded bg-emerald-50 p-2 text-sm"><div className="text-xs text-emerald-700">{t.ticket.resolution} · {dateTime(k.resolvedAt)}</div><p className="whitespace-pre-line">{k.resolution}</p></div>}
          </Card>
          <Card title={t.nav.agenda} actions={canWrite(s.role, "activities") && <Link href={`/agenda/new?ticketId=${k.id}`} className="btn-secondary"><Plus size={14} /> {t.activity.new}</Link>}>
            {k.activities.length === 0 ? <Empty>{t.app.noData}</Empty> : (
              <ul className="space-y-2 text-sm">
                {k.activities.map((a) => (
                  <li key={a.id}><Link href={`/agenda/${a.id}`} className="link">{a.title}</Link><div className="text-xs text-slate-500">{t.activityType[a.type]} · {dateTime(a.startAt)} · {a.assignedTo?.name ?? "—"} <Badge tone={activityTone[a.status]}>{t.activityStatus[a.status]}</Badge></div>{a.outcome && <div className="text-xs">{a.outcome}</div>}</li>
                ))}
              </ul>
            )}
          </Card>
          <Card title={t.document.title}><DocumentsPanel ticketId={k.id} /></Card>
        </div>
        {can && (
          <Card title={t.ticket.status}>
            <form action={setTicketStatus.bind(null, k.id)} className="space-y-3">
              <select name="status" defaultValue={k.status} className="input">{TICKET_STATUSES.map((x) => <option key={x} value={x}>{t.ticketStatus[x]}</option>)}</select>
              <textarea name="resolution" rows={4} placeholder={t.ticket.resolution} defaultValue={k.resolution ?? ""} className="input" />
              <button className="btn-primary w-full">{t.app.save}</button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
