import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession } from "@/lib/auth";
import { date, money, fullName } from "@/lib/format";
import PrintButton from "./print-button";
import { BrandLogo, TricolorRule } from "@/components/brand";
import { COMPANY } from "@/lib/company";

// Versão para impressão / "salvar como PDF" do navegador (fora do layout com menu)
export default async function QuotePrint({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireSession();
  const { t, locale } = await getDict();
  const q = await db.quote.findUnique({ where: { id }, include: { items: { orderBy: { order: "asc" } }, opportunity: { include: { account: true, contact: true, site: true } } } });
  if (!q) notFound();
  const a = q.opportunity.account;

  return (
    <div className="mx-auto max-w-3xl bg-white p-10 text-sm text-slate-800">
      <div className="no-print mb-6 flex justify-end"><PrintButton label={t.quote.print} /></div>
      {/* Cabeçalho com a identidade da empresa (escopo 3.6) */}
      <div className="mb-2 flex items-start justify-between gap-6">
        <div className="flex items-center gap-4">
          <BrandLogo width={84} className="rounded-md" />
          <div className="text-xs leading-relaxed text-slate-600">
            <div className="text-sm font-semibold text-brand-900">{COMPANY.name}</div>
            <div>{COMPANY.address}, {COMPANY.city}</div>
            <div>{t.account.vatNumber} {COMPANY.vat}</div>
            <div>{COMPANY.phone} · {COMPANY.email}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-extrabold tracking-tight text-brand-700">{t.quote.heading}</div>
          <div className="mt-1 text-slate-500">{q.number} · v{q.version}</div>
          <div className="text-slate-500">{date(q.createdAt)}</div>
        </div>
      </div>
      <TricolorRule className="mb-8 mt-4" />
      <div className="mb-8 rounded-xl border border-line p-4">
        <div className="text-xs font-semibold text-slate-500">{t.opportunity.account}</div>
        <div className="font-semibold">{a.legalName ?? a.name}</div>
        {a.address && <div>{a.address}</div>}
        <div>{[a.postalCode, a.city, a.province && `(${a.province})`].filter(Boolean).join(" ")}</div>
        {a.vatNumber && <div>{t.account.vatNumber}: {a.vatNumber}</div>}
        {q.opportunity.contact && <div className="mt-1">{t.opportunity.contact}: {fullName(q.opportunity.contact)}</div>}
      </div>
      <h1 className="mb-1 text-lg font-semibold">{q.title}</h1>
      {q.opportunity.site && <p className="mb-4 text-slate-500">{t.opportunity.site}: {q.opportunity.site.name}{q.opportunity.site.address ? `, ${q.opportunity.site.address}` : ""}</p>}
      <table className="mb-6 w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-brand-800 text-left text-brand-900"><th className="py-2">{t.quote.description}</th><th className="py-2 text-right">{t.quote.quantity}</th><th className="py-2 text-right">{t.quote.unitPrice}</th><th className="py-2 text-right">{t.app.total}</th></tr>
        </thead>
        <tbody>
          {q.items.map((i) => (
            <tr key={i.id} className="border-b border-slate-200">
              <td className="py-2">{i.description}</td>
              <td className="py-2 text-right">{Number(i.quantity)}</td>
              <td className="py-2 text-right">{money(i.unitPrice, locale)}</td>
              <td className="py-2 text-right">{money(Number(i.quantity) * Number(i.unitPrice), locale)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={3} className="py-3 text-right font-semibold">{t.app.total} ({t.quote.vatExcluded})</td><td className="py-3 text-right text-lg font-bold">{money(q.total, locale)}</td></tr>
        </tfoot>
      </table>
      {q.notes && <p className="mb-6 whitespace-pre-line">{q.notes}</p>}
      {q.validUntil && <p className="text-slate-500">{t.quote.validUntil}: {date(q.validUntil)}</p>}
    </div>
  );
}
