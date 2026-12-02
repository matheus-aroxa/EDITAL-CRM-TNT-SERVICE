import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2, CheckCircle2, MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { completeActivity, deleteActivity } from "@/actions/activities";
import { PageHeader, Card, Badge, Info, activityTone } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";
import ChecklistsPanel from "@/components/checklists-panel";

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireSession();
  const { t } = await getDict();
  const a = await db.activity.findUnique({ where: { id }, include: { account: true, site: true, opportunity: true, ticket: true, assignedTo: true } });
  if (!a) notFound();
  const can = canWrite(s.role, "activities");
  const data = (a.data ?? {}) as Record<string, string | number | boolean | null>;
  const labels = t.activity.inspectionData as Record<string, string>;

  return (
    <>
      <PageHeader title={<span className="flex items-center gap-2">{a.title} <Badge tone={activityTone[a.status]}>{t.activityStatus[a.status]}</Badge></span>} subtitle={`${t.activityType[a.type]} · ${dateTime(a.startAt)}${a.endAt ? ` → ${dateTime(a.endAt)}` : ""}`}>
        {can && <Link href={`/agenda/${a.id}/edit`} className="btn-secondary"><Pencil size={15} /> {t.app.edit}</Link>}
        {can && <form action={deleteActivity.bind(null, a.id)}><ConfirmButton message={t.app.confirmDelete}><Trash2 size={15} /></ConfirmButton></form>}
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card title={t.app.details}>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
              <Info label={t.activity.assignedTo}>{a.assignedTo?.name}</Info>
              <Info label={t.opportunity.account}>{a.account && <Link className="link" href={`/accounts/${a.account.id}`}>{a.account.name}</Link>}</Info>
              <Info label={t.opportunity.site}>
                {a.site && <span className="inline-flex items-center gap-1">{a.site.name}{a.site.address && <a target="_blank" className="text-brand-600" href={`https://www.google.com/maps/search/${encodeURIComponent([a.site.address, a.site.city].filter(Boolean).join(", "))}`}><MapPin size={13} /></a>}</span>}
              </Info>
              <Info label={t.nav.opportunities}>{a.opportunity && <Link className="link" href={`/opportunities/${a.opportunity.id}`}>#{a.opportunity.code} {a.opportunity.title}</Link>}</Info>
              <Info label={t.ticket.title}>{a.ticket && <Link className="link" href={`/tickets/${a.ticket.id}`}>#{a.ticket.code} {a.ticket.title}</Link>}</Info>
            </dl>
            {a.notes && <p className="mt-3 whitespace-pre-line rounded bg-slate-50 p-2 text-sm">{a.notes}</p>}
            {a.outcome && <div className="mt-3"><div className="text-xs text-slate-500">{t.activity.outcome}</div><p className="whitespace-pre-line text-sm">{a.outcome}</p></div>}
          </Card>

          {a.type === "INSPECTION" && (
            <Card title={t.activity.data}>
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {Object.keys(labels).map((k) => (
                  <Info key={k} label={labels[k]}>{typeof data[k] === "boolean" ? (data[k] ? t.app.yes : t.app.no) : data[k] != null ? String(data[k]) : null}</Info>
                ))}
              </dl>
            </Card>
          )}

          {can && a.status === "PLANNED" && (
            <Card title={t.activity.complete}>
              <form action={completeActivity.bind(null, a.id)} className="flex flex-col gap-2 md:flex-row">
                <textarea name="outcome" rows={2} placeholder={t.activity.outcome} className="input" />
                <button className="btn-primary self-end"><CheckCircle2 size={15} /> {t.activity.complete}</button>
              </form>
            </Card>
          )}
        </div>
        <Card title={t.checklist.title}><ChecklistsPanel activityId={a.id} path={`/agenda/${a.id}`} /></Card>
      </div>
    </>
  );
}
