import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer, Copy, Send, Check, X, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { date, money, toDateInput } from "@/lib/format";
import { saveQuote, setQuoteStatus, createQuoteVersion, deleteQuote } from "@/actions/quotes";
import { PageHeader, Card, Badge, Field, quoteTone } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";
import ItemsEditor from "./items-editor";

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireSession();
  const { t, locale } = await getDict();
  const q = await db.quote.findUnique({
    where: { id },
    include: { items: { orderBy: { order: "asc" } }, opportunity: { include: { account: true, quotes: { orderBy: { version: "desc" } } } }, createdBy: true },
  });
  if (!q) notFound();
  const can = canWrite(s.role, "quotes");
  const editable = can && q.status === "DRAFT";
  const isLatest = q.opportunity.quotes[0]?.id === q.id;

  return (
    <>
      <PageHeader
        title={<span className="flex items-center gap-2">{q.number} · v{q.version} <Badge tone={quoteTone[q.status]}>{t.quoteStatus[q.status]}</Badge></span>}
        subtitle={<><Link href={`/opportunities/${q.opportunityId}`} className="link">#{q.opportunity.code} {q.opportunity.title}</Link> · <Link href={`/accounts/${q.opportunity.accountId}`} className="link">{q.opportunity.account.name}</Link></>}
      >
        <a href={`/quotes/${q.id}/print`} target="_blank" className="btn-secondary"><Printer size={15} /> {t.quote.print}</a>
        {can && q.status === "DRAFT" && <form action={setQuoteStatus.bind(null, q.id, "SENT")}><button className="btn-primary"><Send size={15} /> {t.quote.markSent}</button></form>}
        {can && q.status === "SENT" && (
          <>
            <form action={setQuoteStatus.bind(null, q.id, "ACCEPTED")}><button className="btn-primary"><Check size={15} /> {t.quote.markAccepted}</button></form>
            <form action={setQuoteStatus.bind(null, q.id, "REJECTED")}><button className="btn-danger"><X size={15} /> {t.quote.markRejected}</button></form>
          </>
        )}
        {can && isLatest && <form action={createQuoteVersion.bind(null, q.opportunityId)}><ConfirmButton message={t.quote.confirmNewVersion} className="btn-secondary"><Copy size={15} /> {t.quote.newVersion}</ConfirmButton></form>}
        {can && isLatest && <form action={deleteQuote.bind(null, q.id)}><ConfirmButton message={t.app.confirmDelete}><Trash2 size={15} /></ConfirmButton></form>}
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <form action={saveQuote.bind(null, q.id)} className="space-y-4 lg:col-span-3">
          <Card title={t.quote.items}>
            <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <Field label={t.quote.title} className="md:col-span-2"><input name="title" required defaultValue={q.title} readOnly={!editable} className="input" /></Field>
              <Field label={t.quote.validUntil}><input name="validUntil" type="date" defaultValue={toDateInput(q.validUntil)} readOnly={!editable} className="input" /></Field>
            </div>
            <ItemsEditor
              initial={q.items.map((i) => ({ description: i.description, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) }))}
              labels={{ description: t.quote.description, quantity: t.quote.quantity, unitPrice: t.quote.unitPrice, total: t.app.total, addItem: t.quote.addItem }}
              locale={locale}
              readOnly={!editable}
            />
            <Field label={t.account.notes} className="mt-4"><textarea name="notes" rows={3} defaultValue={q.notes ?? ""} readOnly={!editable} className="input" /></Field>
            {editable && <div className="mt-4 flex justify-end"><button className="btn-primary">{t.app.save}</button></div>}
          </Card>
        </form>

        <Card title={t.opportunity.quotes}>
          <ul className="space-y-2 text-sm">
            {q.opportunity.quotes.map((v) => (
              <li key={v.id} className={`rounded border p-2 ${v.id === q.id ? "border-brand-500 bg-brand-50" : "border-slate-200"}`}>
                <Link href={`/quotes/${v.id}`} className="font-medium link">v{v.version}</Link> <Badge tone={quoteTone[v.status]}>{t.quoteStatus[v.status]}</Badge>
                <div className="text-xs text-slate-500">{money(v.total, locale)} · {date(v.sentAt ?? v.createdAt)}</div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
