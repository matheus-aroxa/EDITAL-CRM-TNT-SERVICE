import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { STAGES } from "@/lib/constants";
import { userOptions } from "@/lib/lookups";
import { PageHeader, LinkButton } from "@/components/ui";
import Select from "@/components/select";
import Board from "./board";

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ owner?: string; closed?: string }> }) {
  const sp = await searchParams;
  const s = await requireSession();
  const { t, locale } = await getDict();
  const since = new Date(Date.now() - 90 * 86400000);
  // ganhas/perdidas aparecem só dos últimos 90 dias para o quadro não crescer sem fim
  const opps = await db.opportunity.findMany({
    where: { ...(sp.owner ? { ownerId: sp.owner } : {}), OR: [{ stage: { notIn: ["WON", "LOST"] } }, { closedAt: { gte: since } }] },
    include: { account: { select: { name: true } }, owner: { select: { name: true } } },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
  });
  const users = await userOptions();
  const cards = opps.map((o) => ({
    id: o.id, code: o.code, title: o.title, account: o.account.name, value: Number(o.estimatedValue ?? 0), priority: o.priority,
    owner: o.owner?.name ?? null, days: Math.floor((Date.now() - o.stageChangedAt.getTime()) / 86400000), stage: o.stage,
  }));

  return (
    <>
      <PageHeader title={t.nav.pipeline}>
        <form className="flex gap-2">
          <Select name="owner" defaultValue={sp.owner} emptyLabel={`${t.opportunity.owner}: ${t.app.all}`} options={users} />
          <button className="btn-secondary">{t.app.filter}</button>
        </form>
        {canWrite(s.role, "opportunities") && <LinkButton href="/opportunities/new" variant="primary"><Plus size={15} /> {t.opportunity.new}</LinkButton>}
      </PageHeader>
      <Board cards={cards} stages={[...STAGES]} stageLabels={t.stage} priorityLabels={t.priority} lostPrompt={t.opportunity.lostReason} moveLabel={t.opportunity.stage} canEdit={canWrite(s.role, "opportunities")} locale={locale} />
    </>
  );
}
