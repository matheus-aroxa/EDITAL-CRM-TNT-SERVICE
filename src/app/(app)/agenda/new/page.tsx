import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { toDateTimeInput } from "@/lib/format";
import { saveActivity } from "@/actions/activities";
import { PageHeader } from "@/components/ui";
import ActivityForm from "../activity-form";
import { activityFormProps } from "../form-data";

export default async function NewActivityPage({ searchParams }: { searchParams: Promise<{ accountId?: string; opportunityId?: string; ticketId?: string; date?: string; type?: string }> }) {
  const s = await requireWrite("activities");
  const sp = await searchParams;
  const { t } = await getDict();
  const props = await activityFormProps();

  // pré-preenche cliente/local a partir da oportunidade ou do chamado de origem
  let accountId = sp.accountId ?? null, siteId: string | null = null, title = "";
  if (sp.opportunityId) {
    const o = await db.opportunity.findUnique({ where: { id: sp.opportunityId }, include: { account: true } });
    if (o) { accountId = o.accountId; siteId = o.siteId; title = o.title; }
  }
  if (sp.ticketId) {
    const k = await db.ticket.findUnique({ where: { id: sp.ticketId } });
    if (k) { accountId = k.accountId; siteId = k.siteId; title = k.title; }
  }
  const start = sp.date ? new Date(`${sp.date}T09:00`) : new Date(Math.ceil(Date.now() / 3600000) * 3600000);
  const back = sp.opportunityId ? `/opportunities/${sp.opportunityId}` : sp.ticketId ? `/tickets/${sp.ticketId}` : accountId ? `/accounts/${accountId}` : "/agenda";

  return (
    <>
      <PageHeader title={t.activity.new} />
      <ActivityForm
        {...props}
        action={saveActivity.bind(null, null)}
        cancelHref={back}
        initial={{ type: sp.type ?? (sp.ticketId ? "SUPPORT" : "MEETING"), title, accountId, siteId, opportunityId: sp.opportunityId, ticketId: sp.ticketId, assignedToId: s.userId, startAt: toDateTimeInput(start) }}
      />
    </>
  );
}
