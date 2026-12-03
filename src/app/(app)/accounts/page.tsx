import Link from "next/link";
import { Plus, Download } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { lookupOptions, lookupLabel } from "@/lib/lookups";
import { PageHeader, Badge, accountTone, Empty, LinkButton } from "@/components/ui";
import Select from "@/components/select";

export default async function AccountsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await requireSession();
  const { t, locale } = await getDict();

  const where: Prisma.AccountWhereInput = {};
  if (sp.type) where.type = sp.type as Prisma.AccountWhereInput["type"];
  if (sp.sector) where.sectorId = sp.sector;
  if (sp.channel) where.channelId = sp.channel;
  if (sp.q) {
    where.OR = [
      { name: { contains: sp.q, mode: "insensitive" } },
      { city: { contains: sp.q, mode: "insensitive" } },
      { vatNumber: { contains: sp.q, mode: "insensitive" } },
      { contacts: { some: { OR: [{ firstName: { contains: sp.q, mode: "insensitive" } }, { lastName: { contains: sp.q, mode: "insensitive" } }, { email: { contains: sp.q, mode: "insensitive" } }] } } },
    ];
  }

  const [rows, sectors, channels] = await Promise.all([
    db.account.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        sector: true, channel: true, owner: { select: { name: true } },
        contacts: { where: { isPrimary: true }, take: 1 },
        _count: { select: { sites: true, opportunities: { where: { stage: { notIn: ["WON", "LOST"] } } } } },
      },
    }),
    lookupOptions("SECTOR", locale),
    lookupOptions("CHANNEL", locale),
  ]);

  return (
    <>
      <PageHeader title={t.account.title} subtitle={`${rows.length} ${t.app.total.toLowerCase()}`}>
        <a href={`/api/export/accounts?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString()}`} className="btn-secondary"><Download size={15} /> CSV</a>
        {canWrite(s.role, "accounts") && (
          <LinkButton href="/accounts/new" variant="primary">
            <Plus size={15} /> {t.account.new}
          </LinkButton>
        )}
      </PageHeader>

      <form className="card mb-4 grid grid-cols-2 gap-3 p-3 md:grid-cols-5">
        <input name="q" defaultValue={sp.q} placeholder={`${t.app.search}...`} className="input md:col-span-2" />
        <Select name="type" defaultValue={sp.type} emptyLabel={`${t.account.type}: ${t.app.all}`} options={(["PROSPECT", "CUSTOMER", "PARTNER"] as const).map((v) => ({ value: v, label: t.accountType[v] }))} />
        <Select name="sector" defaultValue={sp.sector} emptyLabel={`${t.account.sector}: ${t.app.all}`} options={sectors} />
        <div className="flex gap-2">
          <Select name="channel" defaultValue={sp.channel} emptyLabel={`${t.account.channel}: ${t.app.all}`} options={channels} />
          <button className="btn-secondary">{t.app.filter}</button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>{t.account.name}</th>
              <th>{t.account.type}</th>
              <th>{t.account.sector}</th>
              <th>{t.account.city}</th>
              <th>{t.account.contacts}</th>
              <th>{t.account.channel}</th>
              <th>{t.account.owner}</th>
              <th className="text-right">{t.nav.opportunities}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td>
                  <Link href={`/accounts/${a.id}`} className="font-medium link">{a.name}</Link>
                  {a.vatNumber && <div className="text-xs text-slate-400">{a.vatNumber}</div>}
                </td>
                <td><Badge tone={accountTone[a.type]}>{t.accountType[a.type]}</Badge></td>
                <td>{lookupLabel(a.sector, locale) ?? "—"}</td>
                <td>{[a.city, a.province].filter(Boolean).join(" (") + (a.province ? ")" : "") || "—"}</td>
                <td>
                  {a.contacts[0] ? (
                    <>
                      {a.contacts[0].firstName} {a.contacts[0].lastName}
                      <div className="text-xs text-slate-400">{a.contacts[0].phone ?? a.contacts[0].email}</div>
                    </>
                  ) : "—"}
                </td>
                <td>{lookupLabel(a.channel, locale) ?? "—"}</td>
                <td>{a.owner?.name ?? "—"}</td>
                <td className="text-right">{a._count.opportunities}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>{t.app.noData}</Empty>}
      </div>
    </>
  );
}
