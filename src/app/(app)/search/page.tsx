import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession } from "@/lib/auth";
import { fullName } from "@/lib/format";
import { PageHeader, Card, Empty, Badge, stageTone, ticketTone, accountTone } from "@/components/ui";

// Busca global (barra do topo): clientes, contatos, oportunidades, chamados, locais e documentos
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireSession();
  const q = ((await searchParams).q ?? "").trim();
  const { t } = await getDict();
  const has = { contains: q, mode: "insensitive" as const };
  const [accounts, contacts, opps, tickets, sites, docs] = q.length < 2 ? [[], [], [], [], [], []] : await Promise.all([
    db.account.findMany({ where: { OR: [{ name: has }, { vatNumber: has }, { email: has }, { city: has }] }, take: 20 }),
    db.contact.findMany({ where: { OR: [{ firstName: has }, { lastName: has }, { email: has }, { phone: has }] }, include: { account: true }, take: 20 }),
    db.opportunity.findMany({ where: { OR: [{ title: has }, { description: has }] }, include: { account: true }, take: 20 }),
    db.ticket.findMany({ where: { OR: [{ title: has }, { description: has }] }, include: { account: true }, take: 20 }),
    db.site.findMany({ where: { OR: [{ name: has }, { address: has }, { city: has }] }, include: { account: true }, take: 20 }),
    db.document.findMany({ where: { name: has }, select: { id: true, name: true, account: { select: { name: true } } }, take: 20 }),
  ]);
  const total = accounts.length + contacts.length + opps.length + tickets.length + sites.length + docs.length;

  return (
    <>
      <PageHeader title={`${t.app.search}: "${q}"`} subtitle={`${total}`} />
      {total === 0 ? <Card><Empty>{t.app.noData}</Empty></Card> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {accounts.length > 0 && <Card title={t.nav.accounts}><ul className="space-y-1.5 text-sm">{accounts.map((a) => <li key={a.id}><Link className="link" href={`/accounts/${a.id}`}>{a.name}</Link> <Badge tone={accountTone[a.type]}>{t.accountType[a.type]}</Badge> <span className="text-xs text-slate-400">{a.city}</span></li>)}</ul></Card>}
          {contacts.length > 0 && <Card title={t.account.contacts}><ul className="space-y-1.5 text-sm">{contacts.map((c) => <li key={c.id}><Link className="link" href={`/accounts/${c.accountId}?tab=contacts`}>{fullName(c)}</Link> <span className="text-xs text-slate-400">{c.account.name} · {c.email ?? c.phone}</span></li>)}</ul></Card>}
          {opps.length > 0 && <Card title={t.nav.opportunities}><ul className="space-y-1.5 text-sm">{opps.map((o) => <li key={o.id}><Link className="link" href={`/opportunities/${o.id}`}>#{o.code} {o.title}</Link> <Badge tone={stageTone[o.stage]}>{t.stage[o.stage]}</Badge> <span className="text-xs text-slate-400">{o.account.name}</span></li>)}</ul></Card>}
          {tickets.length > 0 && <Card title={t.ticket.title}><ul className="space-y-1.5 text-sm">{tickets.map((k) => <li key={k.id}><Link className="link" href={`/tickets/${k.id}`}>#{k.code} {k.title}</Link> <Badge tone={ticketTone[k.status]}>{t.ticketStatus[k.status]}</Badge> <span className="text-xs text-slate-400">{k.account.name}</span></li>)}</ul></Card>}
          {sites.length > 0 && <Card title={t.account.sites}><ul className="space-y-1.5 text-sm">{sites.map((x) => <li key={x.id}><Link className="link" href={`/accounts/${x.accountId}?tab=sites`}>{x.name}</Link> <span className="text-xs text-slate-400">{x.account.name} · {x.address}</span></li>)}</ul></Card>}
          {docs.length > 0 && <Card title={t.document.title}><ul className="space-y-1.5 text-sm">{docs.map((d) => <li key={d.id}><a className="link" target="_blank" href={`/api/documents/${d.id}`}>{d.name}</a> <span className="text-xs text-slate-400">{d.account?.name}</span></li>)}</ul></Card>}
        </div>
      )}
    </>
  );
}
