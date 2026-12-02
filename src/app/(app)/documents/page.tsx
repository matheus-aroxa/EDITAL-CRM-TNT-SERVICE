import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession } from "@/lib/auth";
import { bytes, date } from "@/lib/format";
import { PageHeader, Badge, Empty } from "@/components/ui";

const CATS = ["QUOTE", "MINUTES", "TECH_SHEET", "INSPECTION", "COMMUNICATION", "CONTRACT", "OTHER"] as const;

// Arquivo documental geral: todos os documentos, ligados ao dossiê de cada cliente (Fase 4)
export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const sp = await searchParams;
  await requireSession();
  const { t } = await getDict();
  const where: Prisma.DocumentWhereInput = {};
  if (sp.category) where.category = sp.category as Prisma.DocumentWhereInput["category"];
  if (sp.q) where.OR = [{ name: { contains: sp.q, mode: "insensitive" } }, { account: { name: { contains: sp.q, mode: "insensitive" } } }];
  const docs = await db.document.findMany({
    where, orderBy: { createdAt: "desc" }, take: 500,
    select: { id: true, name: true, size: true, category: true, createdAt: true, account: { select: { id: true, name: true } }, opportunity: { select: { id: true, code: true, title: true } }, ticket: { select: { id: true, code: true, title: true } }, uploadedBy: { select: { name: true } } },
  });

  return (
    <>
      <PageHeader title={t.document.title} subtitle={`${docs.length}`} />
      <form className="card mb-4 flex flex-wrap gap-2 p-3">
        <input name="q" defaultValue={sp.q} placeholder={`${t.app.search}...`} className="input max-w-sm" />
        <select name="category" defaultValue={sp.category ?? ""} className="input max-w-xs"><option value="">{t.document.category}: {t.app.all}</option>{CATS.map((c) => <option key={c} value={c}>{t.docCategory[c]}</option>)}</select>
        <button className="btn-secondary">{t.app.filter}</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>{t.document.name}</th><th>{t.document.category}</th><th>{t.opportunity.account}</th><th>{t.app.details}</th><th>{t.document.size}</th><th>{t.document.uploadedBy}</th><th>{t.document.date}</th></tr></thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d.id}>
                <td><a href={`/api/documents/${d.id}`} target="_blank" className="link">{d.name}</a></td>
                <td><Badge>{t.docCategory[d.category]}</Badge></td>
                <td>{d.account ? <Link href={`/accounts/${d.account.id}?tab=documents`} className="hover:underline">{d.account.name}</Link> : "—"}</td>
                <td className="text-xs">
                  {d.opportunity && <Link className="link" href={`/opportunities/${d.opportunity.id}`}>#{d.opportunity.code} {d.opportunity.title}</Link>}
                  {d.ticket && <Link className="link" href={`/tickets/${d.ticket.id}`}>#{d.ticket.code} {d.ticket.title}</Link>}
                </td>
                <td>{bytes(d.size)}</td>
                <td>{d.uploadedBy?.name ?? "—"}</td>
                <td>{date(d.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {docs.length === 0 && <Empty>{t.app.noData}</Empty>}
      </div>
    </>
  );
}
