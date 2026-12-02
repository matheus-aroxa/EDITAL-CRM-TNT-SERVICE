import Link from "next/link";
import { Plus, Download } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { lookupOptions, lookupLabel, userOptions } from "@/lib/lookups";
import { money, date } from "@/lib/format";
import { PageHeader, Badge, Empty, LinkButton, stageTone, priorityTone } from "@/components/ui";
import Select from "@/components/select";
import { STAGES } from "@/lib/constants";

// Lista de pedidos/oportunidades com filtros (fase, prioridade, responsável, categoria)
export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await requireSession();
  const { t, locale } = await getDict();

  const where: Prisma.OpportunityWhereInput = {};
  if (sp.stage === "open") where.stage = { notIn: ["WON", "LOST"] };
  else if (sp.stage) where.stage = sp.stage as Prisma.OpportunityWhereInput["stage"];
  if (sp.priority) where.priority = sp.priority as Prisma.OpportunityWhereInput["priority"];
  if (sp.owner) where.ownerId = sp.owner;
  if (sp.category) where.categoryId = sp.category;
  if (sp.q) where.OR = [{ title: { contains: sp.q, mode: "insensitive" } }, { account: { name: { contains: sp.q, mode: "insensitive" } } }];

  const [rows, users, categories] = await Promise.all([
    db.opportunity.findMany({ where, orderBy: [{ stage: "asc" }, { updatedAt: "desc" }], include: { account: { select: { id: true, name: true } }, owner: { select: { name: true } }, category: true } }),
    userOptions(),
    lookupOptions("REQUEST_CATEGORY", locale),
  ]);
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <PageHeader title={t.opportunity.title} subtitle={`${rows.length} · ${money(rows.reduce((x, o) => x + Number(o.estimatedValue ?? 0), 0), locale)}`}>
        <a href={`/api/export/opportunities?${qs}`} className="btn-secondary"><Download size={15} /> CSV</a>
        <LinkButton href="/pipeline">{t.nav.pipeline}</LinkButton>
        {canWrite(s.role, "opportunities") && <LinkButton href="/opportunities/new" variant="primary"><Plus size={15} /> {t.opportunity.new}</LinkButton>}
      </PageHeader>

      <form className="card mb-4 grid grid-cols-2 gap-3 p-3 md:grid-cols-6">
        <input name="q" defaultValue={sp.q} placeholder={`${t.app.search}...`} className="input md:col-span-2" />
        <select name="stage" defaultValue={sp.stage ?? ""} className="input">
          <option value="">{t.opportunity.stage}: {t.app.all}</option>
          <option value="open">{t.dashboard.activeOpps}</option>
          {STAGES.map((st) => <option key={st} value={st}>{t.stage[st]}</option>)}
        </select>
        <Select name="priority" defaultValue={sp.priority} emptyLabel={`${t.opportunity.priority}: ${t.app.all}`} options={(["LOW", "MEDIUM", "HIGH", "URGENT"] as const).map((v) => ({ value: v, label: t.priority[v] }))} />
        <Select name="owner" defaultValue={sp.owner} emptyLabel={`${t.opportunity.owner}: ${t.app.all}`} options={users} />
        <div className="flex gap-2">
          <Select name="category" defaultValue={sp.category} emptyLabel={`${t.opportunity.category}: ${t.app.all}`} options={categories} />
          <button className="btn-secondary">{t.app.filter}</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>{t.opportunity.code}</th><th>{t.opportunity.name}</th><th>{t.opportunity.account}</th><th>{t.opportunity.category}</th><th>{t.opportunity.stage}</th><th>{t.opportunity.priority}</th><th className="text-right">{t.opportunity.estimatedValue}</th><th>{t.opportunity.expectedCloseDate}</th><th>{t.opportunity.owner}</th></tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td className="text-slate-400">#{o.code}</td>
                <td><Link href={`/opportunities/${o.id}`} className="font-medium link">{o.title}</Link></td>
                <td><Link href={`/accounts/${o.account.id}`} className="hover:underline">{o.account.name}</Link></td>
                <td>{lookupLabel(o.category, locale) ?? "—"}</td>
                <td><Badge tone={stageTone[o.stage]}>{t.stage[o.stage]}</Badge></td>
                <td><Badge tone={priorityTone[o.priority]}>{t.priority[o.priority]}</Badge></td>
                <td className="text-right">{money(o.estimatedValue, locale)}</td>
                <td>{date(o.expectedCloseDate)}</td>
                <td>{o.owner?.name ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>{t.app.noData}</Empty>}
      </div>
    </>
  );
}
