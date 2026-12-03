import Link from "next/link";
import { Plus, Check, Trash2, Repeat, Download, Pencil } from "lucide-react";
import clsx from "clsx";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { userOptions, accountOptions, enumOptions } from "@/lib/lookups";
import { date, toDateInput } from "@/lib/format";
import { DEADLINE_TYPES } from "@/lib/constants";
import { saveDeadline, completeDeadline, deleteDeadline } from "@/actions/deadlines";
import { PageHeader, Badge, Empty, Collapsible, Field } from "@/components/ui";
import Select from "@/components/select";
import ConfirmButton from "@/components/confirm-button";

type T = Awaited<ReturnType<typeof getDict>>["t"];
type Opt = { value: string; label: string };

function DeadlineForm({ action, t, users, accounts, d, accountId }: { action: (fd: FormData) => Promise<void>; t: T; users: Opt[]; accounts: Opt[]; d?: Prisma.DeadlineGetPayload<object>; accountId?: string }) {
  return (
    <form action={action} className="grid grid-cols-1 gap-3 text-left md:grid-cols-4">
      <Field label={`${t.deadline.name} *`} className="md:col-span-2"><input name="title" required defaultValue={d?.title} className="input" /></Field>
      <Field label={t.deadline.type}><Select name="type" empty={false} defaultValue={d?.type ?? "CHECK"} options={enumOptions(DEADLINE_TYPES, t.deadlineType)} /></Field>
      <Field label={`${t.deadline.dueDate} *`}><input name="dueDate" type="date" required defaultValue={toDateInput(d?.dueDate)} className="input" /></Field>
      <Field label={t.opportunity.account} className="md:col-span-2"><Select name="accountId" defaultValue={d?.accountId ?? accountId} options={accounts} /></Field>
      <Field label={t.activity.assignedTo}><Select name="assignedToId" defaultValue={d?.assignedToId} options={users} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t.deadline.remindDaysBefore}><input name="remindDaysBefore" type="number" min="0" defaultValue={d?.remindDaysBefore ?? 7} className="input" /></Field>
        <Field label={t.deadline.recurrenceMonths}><input name="recurrenceMonths" type="number" min="1" defaultValue={d?.recurrenceMonths ?? ""} className="input" /></Field>
      </div>
      <Field label={t.account.notes} className="md:col-span-3"><input name="notes" defaultValue={d?.notes ?? ""} className="input" /></Field>
      <div className="flex items-end justify-end"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}

// Prazos e lembretes (Fase 4): renovações, controles periódicos, pedidos de documentos, recontatos
export default async function DeadlinesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await requireSession();
  const { t } = await getDict();
  const show = sp.show ?? "open";
  const now = new Date();
  const where: Prisma.DeadlineWhereInput = show === "done" ? { done: true } : show === "overdue" ? { done: false, dueDate: { lt: now } } : { done: false };
  if (sp.type) where.type = sp.type as Prisma.DeadlineWhereInput["type"];
  if (sp.user) where.assignedToId = sp.user;

  const [rows, users, accounts] = await Promise.all([
    db.deadline.findMany({ where, orderBy: { dueDate: show === "done" ? "desc" : "asc" }, take: 300, include: { account: { select: { id: true, name: true } }, asset: { select: { name: true } }, assignedTo: { select: { name: true } } } }),
    userOptions(),
    accountOptions(),
  ]);
  const can = canWrite(s.role, "deadlines");
  const tabs = [["open", t.deadline.upcoming], ["overdue", t.deadline.overdue], ["done", t.deadline.done]] as const;

  return (
    <>
      <PageHeader title={t.deadline.title}>
        <a href="/api/export/deadlines" className="btn-secondary"><Download size={15} /> CSV</a>
      </PageHeader>
      {can && (
        <details open={sp.new === "1"} className="mb-4">
          <summary className="btn-primary list-none [&::-webkit-details-marker]:hidden"><Plus size={15} /> {t.deadline.new}</summary>
          <div className="card mt-3 p-4"><DeadlineForm action={saveDeadline.bind(null, null)} t={t} users={users} accounts={accounts} accountId={sp.accountId} /></div>
        </details>
      )}
      <form className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <div className="flex rounded-md border border-slate-300 bg-white p-0.5 text-sm">
          {tabs.map(([k, l]) => <Link key={k} href={`?show=${k}`} className={clsx("rounded px-3 py-1", show === k ? "bg-brand-600 text-white" : "text-slate-600")}>{l}</Link>)}
        </div>
        <input type="hidden" name="show" value={show} />
        <div className="w-48"><Select name="type" defaultValue={sp.type} emptyLabel={`${t.deadline.type}: ${t.app.all}`} options={enumOptions(DEADLINE_TYPES, t.deadlineType)} /></div>
        <div className="w-48"><Select name="user" defaultValue={sp.user} emptyLabel={`${t.activity.assignedTo}: ${t.app.all}`} options={users} /></div>
        <button className="btn-secondary">{t.app.filter}</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>{t.deadline.dueDate}</th><th>{t.deadline.name}</th><th>{t.deadline.type}</th><th>{t.opportunity.account}</th><th>{t.activity.assignedTo}</th><th>{t.deadline.remindDaysBefore}</th><th /></tr></thead>
          <tbody>
            {rows.map((d) => {
              const days = Math.ceil((d.dueDate.getTime() - now.getTime()) / 86400000);
              return (
                <tr key={d.id}>
                  <td className="whitespace-nowrap">
                    <Badge tone={d.done ? "green" : days < 0 ? "red" : days <= d.remindDaysBefore ? "amber" : "gray"}>{date(d.dueDate)}</Badge>
                    {!d.done && <div className="mt-0.5 text-xs text-slate-400">{days < 0 ? `${-days} d ${t.deadline.overdue.toLowerCase()}` : `${days} d`}</div>}
                  </td>
                  <td>
                    <span className="font-medium">{d.title}</span> {d.recurrenceMonths && <Repeat size={12} className="inline text-slate-400" />}
                    {d.asset && <div className="text-xs text-slate-400">{d.asset.name}</div>}
                    {d.notes && <div className="text-xs text-slate-500">{d.notes}</div>}
                  </td>
                  <td>{t.deadlineType[d.type]}</td>
                  <td>{d.account ? <Link className="hover:underline" href={`/accounts/${d.account.id}`}>{d.account.name}</Link> : "—"}</td>
                  <td>{d.assignedTo?.name ?? "—"}</td>
                  <td>{d.remindDaysBefore} d{d.recurrenceMonths ? ` · ↻ ${d.recurrenceMonths}m` : ""}</td>
                  <td className="w-36">
                    {can && (
                      <div className="flex justify-end gap-1">
                        {!d.done && <form action={completeDeadline.bind(null, d.id)}><button className="btn-ghost text-emerald-600" title={t.deadline.markDone}><Check size={15} /></button></form>}
                        <Collapsible label={<Pencil size={14} />} buttonClass="btn-ghost" className="lg:[&[open]]:absolute lg:[&[open]]:right-10 lg:[&[open]]:z-20 lg:[&[open]]:w-[760px] [&[open]>div]:bg-white [&[open]>div]:shadow-lg">
                          <DeadlineForm action={saveDeadline.bind(null, d.id)} t={t} users={users} accounts={accounts} d={d} />
                        </Collapsible>
                        <form action={deleteDeadline.bind(null, d.id)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={14} /></ConfirmButton></form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>{t.app.noData}</Empty>}
      </div>
    </>
  );
}
