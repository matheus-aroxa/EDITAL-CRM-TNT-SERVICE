import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { userOptions, enumOptions } from "@/lib/lookups";
import { TICKET_TYPES, PRIORITIES } from "@/lib/constants";

export async function ticketFormProps() {
  const { t } = await getDict();
  const [accounts, users] = await Promise.all([
    db.account.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, sites: { select: { id: true, name: true } }, assets: { select: { id: true, name: true } } } }),
    userOptions(),
  ]);
  return {
    accounts: accounts.map((a) => ({ id: a.id, name: a.name, sites: a.sites.map((x) => ({ value: x.id, label: x.name })), assets: a.assets.map((x) => ({ value: x.id, label: x.name })) })),
    users,
    types: enumOptions(TICKET_TYPES, t.ticketType),
    priorities: enumOptions(PRIORITIES, t.priority),
    labels: { title: t.ticket.name, type: t.ticket.type, priority: t.ticket.priority, account: t.opportunity.account, site: t.opportunity.site, asset: t.ticket.asset, assignedTo: t.activity.assignedTo, description: t.ticket.description, save: t.app.save, cancel: t.app.cancel },
  };
}
