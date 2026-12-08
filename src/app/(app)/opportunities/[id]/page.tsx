import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2, Plus, Check } from "lucide-react";
import clsx from "clsx";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { lookupLabel } from "@/lib/lookups";
import { date, dateTime, money, fullName } from "@/lib/format";
import { STAGES } from "@/lib/constants";
import { deleteOpportunity, moveStageForm } from "@/actions/opportunities";
import { createQuoteVersion } from "@/actions/quotes";
import { addNote } from "@/actions/accounts";
import { PageHeader, Card, Badge, Info, Empty, Collapsible, stageTone, priorityTone, quoteTone, activityTone } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";
import Timeline from "@/components/timeline";
import DocumentsPanel from "@/components/documents-panel";
import CommunicationsPanel from "@/components/communications-panel";
import ChecklistsPanel from "@/components/checklists-panel";

const TABS = ["overview", "timeline", "documents", "communications"] as const;
const FLOW = STAGES.filter((s) => s !== "LOST");

export default async function OpportunityPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? sp.tab! : "overview";
  const s = await requireSession();
  const { t, locale } = await getDict();

  const o = await db.opportunity.findUnique({
    where: { id },
    include: {
      account: true, contact: true, site: true, category: true, owner: true,
      quotes: { orderBy: { version: "desc" } },
      activities: { orderBy: { startAt: "desc" }, include: { assignedTo: { select: { name: true } } } },
      notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
      stageHistory: { orderBy: { changedAt: "asc" } },
      _count: { select: { documents: true, communications: true } },
    },
  });
  if (!o) notFound();
  const userName = new Map((await db.user.findMany({ select: { id: true, name: true } })).map((u) => [u.id, u.name]));
  const can = canWrite(s.role, "opportunities");
  const currentIdx = FLOW.indexOf(o.stage as (typeof FLOW)[number]);
  const daysInStage = Math.floor((Date.now() - o.stageChangedAt.getTime()) / 86400000);
  const path = `/opportunities/${o.id}`;

  return (
    <>
      <PageHeader
        title={<span className="flex items-center gap-2"><span className="text-slate-400">#{o.code}</span> {o.title}</span>}
        subtitle={<><Link href={`/accounts/${o.accountId}`} className="link">{o.account.name}</Link> · <Badge tone={stageTone[o.stage]}>{t.stage[o.stage]}</Badge> · {daysInStage} d · <Badge tone={priorityTone[o.priority]}>{t.priority[o.priority]}</Badge></>}
      >
        {can && <Link href={`${path}/edit`} className="btn-secondary"><Pencil size={15} /> {t.app.edit}</Link>}
        {can && <form action={deleteOpportunity.bind(null, o.id)}><ConfirmButton message={t.app.confirmDelete}><Trash2 size={15} /></ConfirmButton></form>}
      </PageHeader>

      {/* Barra de fases do funil: clique avança/retrocede; "Perdido" pede motivo */}
      <div className="card no-print mb-4 p-3">
        <div className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap sm:items-start">
          {FLOW.map((st, i) => (
            <form key={st} action={moveStageForm.bind(null, o.id)} className="flex-1">
              <input type="hidden" name="stage" value={st} />
              <button
                disabled={!can || o.stage === st}
                className={clsx(
                  "flex w-full items-center justify-center gap-1 rounded px-2 py-2 text-xs font-medium transition-colors",
                  o.stage === st ? (st === "WON" ? "bg-emerald-600 text-white" : "bg-brand-600 text-white") : i < currentIdx && o.stage !== "LOST" ? "bg-brand-100 text-brand-700 hover:bg-brand-200" : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                )}
              >
                {i < currentIdx && o.stage !== "LOST" && <Check size={12} />} <span className="sm:hidden">{i + 1}.</span> {t.stage[st]}
              </button>
            </form>
          ))}
          {can && (
            <Collapsible className="col-span-2 sm:col-auto [&>button]:w-full sm:[&>button]:w-auto" label={t.stage.LOST} buttonClass={clsx("btn text-xs", o.stage === "LOST" ? "bg-red-600 text-white" : "bg-red-50 text-red-700 hover:bg-red-100")}>
              <form action={moveStageForm.bind(null, o.id)} className="flex w-full max-w-xs gap-2">
                <input type="hidden" name="stage" value="LOST" />
                <input name="lostReason" required placeholder={t.opportunity.lostReason} defaultValue={o.lostReason ?? ""} className="input" />
                <button className="btn-danger">OK</button>
              </form>
            </Collapsible>
          )}
        </div>
        {o.stage === "LOST" && o.lostReason && <p className="mt-2 text-sm text-red-700">{t.opportunity.lostReason}: {o.lostReason}</p>}
      </div>

      <nav className="no-print mb-4 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200 [scrollbar-width:none]">
        {TABS.map((k) => (
          <Link key={k} href={`${path}?tab=${k}`} className={clsx("-mb-px shrink-0 border-b-2 px-3 py-2 text-sm", tab === k ? "border-brand-600 font-medium text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {{ overview: t.app.details, timeline: t.account.timeline, documents: `${t.document.title} (${o._count.documents})`, communications: `${t.communication.title} (${o._count.communications})` }[k]}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4">
            <Card title={t.app.details}>
              <dl className="grid grid-cols-2 gap-3">
                <Info label={t.opportunity.account}><Link className="link" href={`/accounts/${o.accountId}`}>{o.account.name}</Link></Info>
                <Info label={t.opportunity.contact}>{o.contact && <>{fullName(o.contact)}<div className="text-xs text-slate-500">{o.contact.phone ?? o.contact.email}</div></>}</Info>
                <Info label={t.opportunity.site}>{o.site?.name}</Info>
                <Info label={t.opportunity.category}>{lookupLabel(o.category, locale)}</Info>
                <Info label={t.opportunity.estimatedValue}>{money(o.estimatedValue, locale)}</Info>
                <Info label={t.opportunity.probability}>{o.probability != null ? `${o.probability}%` : null}</Info>
                <Info label={t.opportunity.expectedCloseDate}>{date(o.expectedCloseDate)}</Info>
                <Info label={t.opportunity.owner}>{o.owner?.name}</Info>
              </dl>
              {o.description && <p className="mt-3 whitespace-pre-line rounded bg-slate-50 p-2 text-sm text-slate-600">{o.description}</p>}
            </Card>
            <Card title={t.opportunity.history}>
              <ol className="space-y-1.5 text-sm">
                {o.stageHistory.map((h) => (
                  <li key={h.id} className="flex justify-between gap-2"><Badge tone={stageTone[h.toStage]}>{t.stage[h.toStage]}</Badge><span className="text-right text-xs text-slate-400">{dateTime(h.changedAt)}{h.changedById && userName.get(h.changedById) ? ` · ${userName.get(h.changedById)}` : ""}</span></li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="space-y-4 lg:col-span-2">
            <Card title={t.opportunity.quotes} actions={canWrite(s.role, "quotes") && <form action={createQuoteVersion.bind(null, o.id)}>{o.quotes.length ? <ConfirmButton message={t.quote.confirmNewVersion} className="btn-primary"><Plus size={14} /> {t.quote.newVersion}</ConfirmButton> : <button className="btn-primary"><Plus size={14} /> {t.quote.new}</button>}</form>} bodyClass="p-0 overflow-x-auto">
              {o.quotes.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                <table className="table">
                  <thead><tr><th>{t.quote.number}</th><th>{t.quote.version}</th><th>{t.quote.status}</th><th className="text-right">{t.quote.total}</th><th>{t.quote.validUntil}</th></tr></thead>
                  <tbody>
                    {o.quotes.map((q) => (
                      <tr key={q.id}>
                        <td><Link href={`/quotes/${q.id}`} className="link">{q.number}</Link></td>
                        <td>v{q.version}</td>
                        <td><Badge tone={quoteTone[q.status]}>{t.quoteStatus[q.status]}</Badge></td>
                        <td className="text-right">{money(q.total, locale)}</td>
                        <td>{date(q.validUntil)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card title={t.nav.agenda} actions={canWrite(s.role, "activities") && <Link href={`/agenda/new?opportunityId=${o.id}`} className="btn-ghost"><Plus size={14} /></Link>}>
                {o.activities.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                  <ul className="space-y-2 text-sm">
                    {o.activities.map((a) => (
                      <li key={a.id}>
                        <Link href={`/agenda/${a.id}`} className="link">{a.title}</Link>
                        <div className="text-xs text-slate-500">{t.activityType[a.type]} · {dateTime(a.startAt)} · {a.assignedTo?.name ?? "—"} <Badge tone={activityTone[a.status]}>{t.activityStatus[a.status]}</Badge></div>
                        {a.outcome && <div className="text-xs text-slate-600">{a.outcome}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title={t.checklist.title}><ChecklistsPanel opportunityId={o.id} path={path} /></Card>
            </div>

            <Card title={t.account.notes}>
              {canWrite(s.role, "notes") && (
                <form action={addNote} className="mb-3 flex gap-2">
                  <input type="hidden" name="opportunityId" value={o.id} />
                  <input type="hidden" name="accountId" value={o.accountId} />
                  <input name="body" required placeholder={t.note.placeholder} className="input" />
                  <button className="btn-secondary">{t.app.add}</button>
                </form>
              )}
              <ul className="space-y-2">
                {o.notes.map((n) => (
                  <li key={n.id} className="rounded bg-amber-50 p-2 text-sm"><p className="whitespace-pre-line">{n.body}</p><div className="mt-1 text-xs text-slate-400">{dateTime(n.createdAt)} · {n.author?.name}</div></li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}
      {tab === "timeline" && <Card title={t.account.timeline}><Timeline opportunityId={o.id} /></Card>}
      {tab === "documents" && <Card title={t.document.title}><DocumentsPanel opportunityId={o.id} /></Card>}
      {tab === "communications" && <Card title={t.communication.title}><CommunicationsPanel accountId={o.accountId} opportunityId={o.id} /></Card>}
    </>
  );
}
