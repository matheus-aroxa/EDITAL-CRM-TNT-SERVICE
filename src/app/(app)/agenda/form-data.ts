import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { userOptions, enumOptions } from "@/lib/lookups";
import { ACTIVITY_TYPES, ACTIVITY_STATUSES } from "@/lib/constants";

export async function activityFormProps() {
  const { t } = await getDict();
  const [accounts, users] = await Promise.all([
    db.account.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true, name: true,
        sites: { select: { id: true, name: true }, orderBy: { name: "asc" } },
        opportunities: { select: { id: true, code: true, title: true }, orderBy: { code: "desc" } },
        tickets: { select: { id: true, code: true, title: true }, orderBy: { code: "desc" } },
      },
    }),
    userOptions(),
  ]);
  return {
    accounts: accounts.map((a) => ({
      id: a.id, name: a.name,
      sites: a.sites.map((x) => ({ value: x.id, label: x.name })),
      opportunities: a.opportunities.map((x) => ({ value: x.id, label: `#${x.code} ${x.title}` })),
      tickets: a.tickets.map((x) => ({ value: x.id, label: `#${x.code} ${x.title}` })),
    })),
    users,
    types: enumOptions(ACTIVITY_TYPES, t.activityType),
    statuses: enumOptions(ACTIVITY_STATUSES, t.activityStatus),
    labels: {
      ...t.activity.inspectionData,
      type: t.activity.type, title: t.activity.name, status: t.activity.status, startAt: t.activity.startAt, endAt: t.activity.endAt,
      assignedTo: t.activity.assignedTo, account: t.opportunity.account, site: t.opportunity.site, opportunity: t.nav.opportunities, ticket: t.ticket.title,
      outcome: t.activity.outcome, notes: t.activity.notes, data: t.activity.data, save: t.app.save, cancel: t.app.cancel,
    },
  };
}
