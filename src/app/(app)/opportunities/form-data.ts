import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { lookupOptions, userOptions } from "@/lib/lookups";
import { fullName } from "@/lib/format";
import { PRIORITIES } from "@/lib/constants";

// Dados de apoio do formulário de oportunidade (listas de clientes, contatos, locais, usuários...)
export async function opportunityFormProps() {
  const { t, locale } = await getDict();
  const [accounts, categories, users] = await Promise.all([
    db.account.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, contacts: { orderBy: { isPrimary: "desc" } }, sites: { orderBy: { name: "asc" } } } }),
    lookupOptions("REQUEST_CATEGORY", locale),
    userOptions(),
  ]);
  return {
    accounts: accounts.map((a) => ({ id: a.id, name: a.name, contacts: a.contacts.map((c) => ({ value: c.id, label: fullName(c) })), sites: a.sites.map((x) => ({ value: x.id, label: x.name })) })),
    categories,
    users,
    priorities: PRIORITIES.map((p) => ({ value: p, label: t.priority[p] })),
    labels: {
      title: t.opportunity.name, description: t.opportunity.description, account: t.opportunity.account, contact: t.opportunity.contact, site: t.opportunity.site,
      category: t.opportunity.category, priority: t.opportunity.priority, owner: t.opportunity.owner, estimatedValue: t.opportunity.estimatedValue,
      probability: t.opportunity.probability, expectedCloseDate: t.opportunity.expectedCloseDate, save: t.app.save, cancel: t.app.cancel,
    },
  };
}
