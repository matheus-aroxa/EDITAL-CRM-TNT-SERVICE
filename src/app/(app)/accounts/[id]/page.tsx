import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, Trash2, Plus, Download, MapPin, Star } from "lucide-react";
import clsx from "clsx";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { lookupLabel, lookupOptions } from "@/lib/lookups";
import { date, dateTime, money, fullName, toDateInput } from "@/lib/format";
import { deleteAccount, saveContact, deleteContact, saveSite, deleteSite, saveAsset, deleteAsset, addNote } from "@/actions/accounts";
import { PageHeader, Card, Badge, Info, Empty, Collapsible, Field, Stat, accountTone, stageTone, priorityTone, ticketTone, activityTone } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";
import Select from "@/components/select";
import Timeline from "@/components/timeline";
import DocumentsPanel from "@/components/documents-panel";
import CommunicationsPanel from "@/components/communications-panel";

const TABS = ["overview", "contacts", "sites", "timeline", "documents", "communications"] as const;

export default async function AccountPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const tab = (TABS as readonly string[]).includes((await searchParams).tab ?? "") ? (await searchParams).tab! : "overview";
  const s = await requireSession();
  const { t, locale } = await getDict();

  const a = await db.account.findUnique({
    where: { id },
    include: {
      sector: true, need: true, channel: true, owner: true,
      contacts: { orderBy: [{ isPrimary: "desc" }, { firstName: "asc" }] },
      sites: { include: { siteType: true, _count: { select: { assets: true } } }, orderBy: { name: "asc" } },
      assets: { include: { site: true }, orderBy: { name: "asc" } },
      opportunities: { orderBy: { updatedAt: "desc" }, include: { owner: { select: { name: true } } } },
      activities: { where: { status: "PLANNED" }, orderBy: { startAt: "asc" }, take: 8, include: { assignedTo: { select: { name: true } } } },
      tickets: { where: { status: { in: ["OPEN", "IN_PROGRESS", "WAITING"] } }, orderBy: { createdAt: "desc" } },
      deadlines: { where: { done: false }, orderBy: { dueDate: "asc" }, take: 8 },
      noteEntries: { orderBy: { createdAt: "desc" }, take: 5, include: { author: { select: { name: true } } } },
      _count: { select: { documents: true, communications: true } },
    },
  });
  if (!a) notFound();

  const canEdit = canWrite(s.role, "accounts");
  const openOpps = a.opportunities.filter((o) => o.stage !== "WON" && o.stage !== "LOST");
  const wonValue = a.opportunities.filter((o) => o.stage === "WON").reduce((sum, o) => sum + Number(o.estimatedValue ?? 0), 0);
  const siteTypes = tab === "sites" ? await lookupOptions("SITE_TYPE", locale) : [];
  const now = new Date();

  const tabLabel: Record<string, string> = {
    overview: t.account.overview, contacts: `${t.account.contacts} (${a.contacts.length})`, sites: `${t.account.sites} (${a.sites.length})`,
    timeline: t.account.timeline, documents: `${t.document.title} (${a._count.documents})`, communications: `${t.communication.title} (${a._count.communications})`,
  };

  return (
    <>
      <PageHeader
        title={<span className="flex items-center gap-2">{a.name} <Badge tone={accountTone[a.type]}>{t.accountType[a.type]}</Badge></span>}
        subtitle={[a.city, lookupLabel(a.sector, locale), a.owner?.name].filter(Boolean).join(" · ")}
      >
        {canWrite(s.role, "opportunities") && <Link href={`/opportunities/new?accountId=${a.id}`} className="btn-primary"><Plus size={15} /> {t.opportunity.new}</Link>}
        <a href={`/api/accounts/${a.id}/export`} className="btn-secondary" title={t.account.exportData}><Download size={15} /> GDPR</a>
        {canEdit && <Link href={`/accounts/${a.id}/edit`} className="btn-secondary"><Pencil size={15} /> {t.app.edit}</Link>}
        {canEdit && (
          <form action={deleteAccount.bind(null, a.id)}>
            <ConfirmButton message={t.app.confirmDelete}><Trash2 size={15} /></ConfirmButton>
          </form>
        )}
      </PageHeader>

      <nav className="no-print mb-4 flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map((k) => (
          <Link key={k} href={`/accounts/${a.id}?tab=${k}`} className={clsx("-mb-px border-b-2 px-3 py-2 text-sm", tab === k ? "border-brand-600 font-medium text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800")}>
            {tabLabel[k]}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4">
            <Card title={t.app.details}>
              <dl className="grid grid-cols-2 gap-3">
                <Info label={t.account.vatNumber}>{a.vatNumber}</Info>
                <Info label={t.account.taxCode}>{a.taxCode}</Info>
                <Info label={t.account.email}>{a.email && <a className="link" href={`mailto:${a.email}`}>{a.email}</a>}</Info>
                <Info label={t.account.phone}>{a.phone}</Info>
                <div className="col-span-2"><Info label={t.account.address}>{[a.address, a.postalCode, a.city, a.province && `(${a.province})`].filter(Boolean).join(" ")}</Info></div>
                <Info label={t.account.sector}>{lookupLabel(a.sector, locale)}</Info>
                <Info label={t.account.need}>{lookupLabel(a.need, locale)}</Info>
                <Info label={t.account.channel}>{lookupLabel(a.channel, locale)}</Info>
                <Info label={t.account.owner}>{a.owner?.name}</Info>
                {a.website && <div className="col-span-2"><Info label={t.account.website}><a className="link" href={a.website.startsWith("http") ? a.website : `https://${a.website}`} target="_blank">{a.website}</a></Info></div>}
              </dl>
              {a.notes && <p className="mt-3 whitespace-pre-line rounded bg-slate-50 p-2 text-sm text-slate-600">{a.notes}</p>}
            </Card>
            <Card title={t.account.contacts} actions={<Link href={`?tab=contacts`} className="text-xs link">{t.app.view}</Link>}>
              {a.contacts.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                <ul className="space-y-2 text-sm">
                  {a.contacts.slice(0, 4).map((c) => (
                    <li key={c.id}>
                      <div className="font-medium">{fullName(c)} {c.isPrimary && <Star size={12} className="inline fill-amber-400 text-amber-400" />}</div>
                      <div className="text-xs text-slate-500">{[c.jobTitle, c.phone, c.email].filter(Boolean).join(" · ")}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title={t.account.notes}>
              {canWrite(s.role, "notes") && (
                <form action={addNote} className="mb-3 space-y-2">
                  <input type="hidden" name="accountId" value={a.id} />
                  <textarea name="body" required rows={2} placeholder={t.note.placeholder} className="input" />
                  <div className="flex justify-end"><button className="btn-secondary">{t.app.add}</button></div>
                </form>
              )}
              <ul className="space-y-2">
                {a.noteEntries.map((n) => (
                  <li key={n.id} className="rounded bg-amber-50 p-2 text-sm">
                    <p className="whitespace-pre-line">{n.body}</p>
                    <div className="mt-1 text-xs text-slate-400">{dateTime(n.createdAt)} · {n.author?.name}</div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="space-y-4 lg:col-span-2">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label={t.dashboard.activeOpps} value={openOpps.length} hint={money(openOpps.reduce((x, o) => x + Number(o.estimatedValue ?? 0), 0), locale)} />
              <Stat label={t.stage.WON} value={money(wonValue, locale)} />
              <Stat label={t.dashboard.openTickets} value={a.tickets.length} tone={a.tickets.length ? "red" : "default"} />
              <Stat label={t.account.sites} value={a.sites.length} hint={`${a.assets.length} ${t.account.assets.toLowerCase()}`} />
            </div>

            <Card title={t.nav.opportunities} bodyClass="p-0 overflow-x-auto">
              {a.opportunities.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                <table className="table">
                  <thead><tr><th>{t.opportunity.name}</th><th>{t.opportunity.stage}</th><th>{t.opportunity.priority}</th><th className="text-right">{t.opportunity.estimatedValue}</th><th>{t.opportunity.owner}</th></tr></thead>
                  <tbody>
                    {a.opportunities.map((o) => (
                      <tr key={o.id}>
                        <td><Link className="link" href={`/opportunities/${o.id}`}>#{o.code} {o.title}</Link></td>
                        <td><Badge tone={stageTone[o.stage]}>{t.stage[o.stage]}</Badge></td>
                        <td><Badge tone={priorityTone[o.priority]}>{t.priority[o.priority]}</Badge></td>
                        <td className="text-right">{money(o.estimatedValue, locale)}</td>
                        <td>{o.owner?.name ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card title={t.dashboard.myAgenda} actions={canWrite(s.role, "activities") && <Link href={`/agenda/new?accountId=${a.id}`} className="btn-ghost"><Plus size={14} /></Link>}>
                {a.activities.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                  <ul className="space-y-2 text-sm">
                    {a.activities.map((x) => (
                      <li key={x.id}>
                        <Link href={`/agenda/${x.id}`} className="link">{x.title}</Link>
                        <div className="text-xs text-slate-500">{t.activityType[x.type]} · {dateTime(x.startAt)} · {x.assignedTo?.name ?? "—"} <Badge tone={activityTone[x.status]}>{t.activityStatus[x.status]}</Badge></div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title={t.ticket.title} actions={canWrite(s.role, "tickets") && <Link href={`/tickets/new?accountId=${a.id}`} className="btn-ghost"><Plus size={14} /></Link>}>
                {a.tickets.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                  <ul className="space-y-2 text-sm">
                    {a.tickets.map((k) => (
                      <li key={k.id}>
                        <Link href={`/tickets/${k.id}`} className="link">#{k.code} {k.title}</Link>
                        <div className="text-xs"><Badge tone={ticketTone[k.status]}>{t.ticketStatus[k.status]}</Badge> <Badge tone={priorityTone[k.priority]}>{t.priority[k.priority]}</Badge></div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title={t.deadline.title} className="md:col-span-2" actions={canWrite(s.role, "deadlines") && <Link href={`/deadlines?new=1&accountId=${a.id}`} className="btn-ghost"><Plus size={14} /></Link>}>
                {a.deadlines.length === 0 ? <Empty>{t.app.noData}</Empty> : (
                  <ul className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
                    {a.deadlines.map((d) => (
                      <li key={d.id} className="flex items-center justify-between rounded border border-slate-100 px-2 py-1.5">
                        <span>{d.title} <span className="text-xs text-slate-400">· {t.deadlineType[d.type]}</span></span>
                        <Badge tone={d.dueDate < now ? "red" : "amber"}>{date(d.dueDate)}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}

      {tab === "contacts" && (
        <Card title={t.account.contacts} actions={canWrite(s.role, "contacts") && <span />}>
          {canWrite(s.role, "contacts") && (
            <Collapsible label={<><Plus size={14} /> {t.contact.new}</>} className="mb-4">
              <ContactForm action={saveContact.bind(null, a.id, null)} t={t} />
            </Collapsible>
          )}
          {a.contacts.length === 0 ? <Empty>{t.app.noData}</Empty> : (
            <div className="overflow-x-auto"><table className="table">
              <thead><tr><th>{t.contact.firstName}</th><th>{t.contact.jobTitle}</th><th>{t.account.email}</th><th>{t.account.phone}</th><th /></tr></thead>
              <tbody>
                {a.contacts.map((c) => (
                  <tr key={c.id}>
                    <td className="font-medium">{fullName(c)} {c.isPrimary && <Badge tone="amber">{t.contact.isPrimary}</Badge>}{c.notes && <div className="text-xs font-normal text-slate-400">{c.notes}</div>}</td>
                    <td>{c.jobTitle ?? "—"}</td>
                    <td>{c.email ? <a className="link" href={`mailto:${c.email}`}>{c.email}</a> : "—"}</td>
                    <td>{c.phone ?? "—"}</td>
                    <td className="w-40">
                      {canWrite(s.role, "contacts") && (
                        <div className="flex justify-end gap-1">
                          <Collapsible label={<Pencil size={14} />} buttonClass="btn-ghost" className="lg:[&[open]]:absolute lg:[&[open]]:right-10 lg:[&[open]]:z-20 lg:[&[open]]:w-[640px] [&[open]>div]:bg-white [&[open]>div]:shadow-lg">
                            <ContactForm action={saveContact.bind(null, a.id, c.id)} t={t} c={c} />
                          </Collapsible>
                          <form action={deleteContact.bind(null, a.id, c.id)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={14} /></ConfirmButton></form>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
        </Card>
      )}

      {tab === "sites" && (
        <div className="space-y-4">
          <Card title={t.account.sites}>
            {canWrite(s.role, "sites") && (
              <Collapsible label={<><Plus size={14} /> {t.site.new}</>} className="mb-4">
                <SiteForm action={saveSite.bind(null, a.id, null)} t={t} siteTypes={siteTypes} />
              </Collapsible>
            )}
            {a.sites.length === 0 ? <Empty>{t.app.noData}</Empty> : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {a.sites.map((site) => (
                  <div key={site.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">{site.name}</div>
                        <div className="text-sm text-slate-500">{[site.address, site.postalCode, site.city, site.province && `(${site.province})`].filter(Boolean).join(" ")}</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {site.siteType && <Badge tone="teal">{lookupLabel(site.siteType, locale)}</Badge>}
                          <Badge>{site._count.assets} {t.account.assets.toLowerCase()}</Badge>
                        </div>
                        {site.notes && <p className="mt-1 text-xs text-slate-500">{site.notes}</p>}
                      </div>
                      <div className="flex gap-1">
                        {(site.latitude !== null || site.address) && (
                          <a className="btn-ghost" target="_blank" title="Maps" href={site.latitude !== null ? `https://www.google.com/maps?q=${site.latitude},${site.longitude}` : `https://www.google.com/maps/search/${encodeURIComponent([site.address, site.city].filter(Boolean).join(", "))}`}><MapPin size={14} /></a>
                        )}
                        {canWrite(s.role, "sites") && <form action={deleteSite.bind(null, a.id, site.id)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={14} /></ConfirmButton></form>}
                      </div>
                    </div>
                    {canWrite(s.role, "sites") && (
                      <Collapsible label={<><Pencil size={12} /> {t.app.edit}</>} buttonClass="btn-ghost text-xs mt-2">
                        <SiteForm action={saveSite.bind(null, a.id, site.id)} t={t} siteTypes={siteTypes} site={site} />
                      </Collapsible>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title={t.account.assets}>
            {canWrite(s.role, "assets") && (
              <Collapsible label={<><Plus size={14} /> {t.asset.new}</>} className="mb-4">
                <AssetForm action={saveAsset.bind(null, a.id, null)} t={t} sites={a.sites} />
              </Collapsible>
            )}
            {a.assets.length === 0 ? <Empty>{t.app.noData}</Empty> : (
              <table className="table">
                <thead><tr><th>{t.asset.name}</th><th>{t.opportunity.site}</th><th>{t.asset.category}</th><th>{t.asset.brandModel}</th><th className="text-right">{t.asset.powerKw}</th><th>{t.asset.installedAt}</th><th>{t.asset.warrantyUntil}</th><th /></tr></thead>
                <tbody>
                  {a.assets.map((x) => (
                    <tr key={x.id}>
                      <td className="font-medium">{x.name}</td>
                      <td>{x.site?.name ?? "—"}</td>
                      <td>{x.category ?? "—"}</td>
                      <td>{x.brandModel ?? "—"}</td>
                      <td className="text-right">{x.powerKw ?? "—"}</td>
                      <td>{date(x.installedAt)}</td>
                      <td>{date(x.warrantyUntil)}</td>
                      <td className="w-24">
                        {canWrite(s.role, "assets") && (
                          <div className="flex justify-end gap-1">
                            <Collapsible label={<Pencil size={14} />} buttonClass="btn-ghost" className="lg:[&[open]]:absolute lg:[&[open]]:right-10 lg:[&[open]]:z-20 lg:[&[open]]:w-[640px] [&[open]>div]:bg-white [&[open]>div]:shadow-lg">
                              <AssetForm action={saveAsset.bind(null, a.id, x.id)} t={t} sites={a.sites} asset={x} />
                            </Collapsible>
                            <form action={deleteAsset.bind(null, a.id, x.id)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={14} /></ConfirmButton></form>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}

      {tab === "timeline" && <Card title={t.account.timeline}><Timeline accountId={a.id} /></Card>}
      {tab === "documents" && <Card title={t.document.title}><DocumentsPanel accountId={a.id} /></Card>}
      {tab === "communications" && <Card title={t.communication.title}><CommunicationsPanel accountId={a.id} /></Card>}
    </>
  );
}

// ── formulários auxiliares (mesmo arquivo para manter tudo da tela 360 junto) ──

type T = Awaited<ReturnType<typeof getDict>>["t"];

function ContactForm({ action, t, c }: { action: (fd: FormData) => Promise<void>; t: T; c?: { firstName: string; lastName: string | null; jobTitle: string | null; email: string | null; phone: string | null; isPrimary: boolean; notes: string | null } }) {
  return (
    <form action={action} className="grid grid-cols-1 gap-3 text-left md:grid-cols-3">
      <Field label={`${t.contact.firstName} *`}><input name="firstName" required defaultValue={c?.firstName} className="input" /></Field>
      <Field label={t.contact.lastName}><input name="lastName" defaultValue={c?.lastName ?? ""} className="input" /></Field>
      <Field label={t.contact.jobTitle}><input name="jobTitle" defaultValue={c?.jobTitle ?? ""} className="input" /></Field>
      <Field label={t.account.email}><input name="email" type="email" defaultValue={c?.email ?? ""} className="input" /></Field>
      <Field label={t.account.phone}><input name="phone" defaultValue={c?.phone ?? ""} className="input" /></Field>
      <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" name="isPrimary" defaultChecked={c?.isPrimary} /> {t.contact.isPrimary}</label>
      <Field label={t.account.notes} className="md:col-span-3"><input name="notes" defaultValue={c?.notes ?? ""} className="input" /></Field>
      <div className="flex justify-end md:col-span-3"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}

function SiteForm({ action, t, siteTypes, site }: { action: (fd: FormData) => Promise<void>; t: T; siteTypes: { value: string; label: string }[]; site?: { name: string; address: string | null; city: string | null; province: string | null; postalCode: string | null; siteTypeId: string | null; notes: string | null; latitude: number | null; longitude: number | null } }) {
  return (
    <form action={action} className="grid grid-cols-1 gap-3 md:grid-cols-4">
      <Field label={`${t.site.name} *`} className="md:col-span-2"><input name="name" required defaultValue={site?.name} className="input" /></Field>
      <Field label={t.site.siteType} className="md:col-span-2"><Select name="siteTypeId" defaultValue={site?.siteTypeId} options={siteTypes} /></Field>
      <Field label={t.account.address} className="md:col-span-2"><input name="address" defaultValue={site?.address ?? ""} className="input" /></Field>
      <Field label={t.account.city}><input name="city" defaultValue={site?.city ?? ""} className="input" /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t.account.province}><input name="province" defaultValue={site?.province ?? ""} className="input" /></Field>
        <Field label={t.account.postalCode}><input name="postalCode" defaultValue={site?.postalCode ?? ""} className="input" /></Field>
      </div>
      <Field label={t.site.coordinates} className="md:col-span-2"><input name="coordinates" placeholder="40.9146, 14.7906" defaultValue={site?.latitude != null ? `${site.latitude}, ${site.longitude}` : ""} className="input" /></Field>
      <Field label={t.account.notes} className="md:col-span-2"><input name="notes" defaultValue={site?.notes ?? ""} className="input" /></Field>
      <div className="flex justify-end md:col-span-4"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}

function AssetForm({ action, t, sites, asset }: { action: (fd: FormData) => Promise<void>; t: T; sites: { id: string; name: string }[]; asset?: { name: string; siteId: string | null; category: string | null; brandModel: string | null; powerKw: number | null; installedAt: Date | null; warrantyUntil: Date | null; notes: string | null } }) {
  return (
    <form action={action} className="grid grid-cols-1 gap-3 text-left md:grid-cols-4">
      <Field label={`${t.asset.name} *`} className="md:col-span-2"><input name="name" required defaultValue={asset?.name} className="input" /></Field>
      <Field label={t.opportunity.site}><Select name="siteId" defaultValue={asset?.siteId} options={sites.map((x) => ({ value: x.id, label: x.name }))} /></Field>
      <Field label={t.asset.category}><input name="category" list="asset-cats" defaultValue={asset?.category ?? ""} className="input" /></Field>
      <datalist id="asset-cats"><option value="Fotovoltaico" /><option value="Accumulo" /><option value="Solare termico" /><option value="Pompa di calore" /><option value="Efficienza energetica" /><option value="Colonnina di ricarica" /></datalist>
      <Field label={t.asset.brandModel} className="md:col-span-2"><input name="brandModel" defaultValue={asset?.brandModel ?? ""} className="input" /></Field>
      <Field label={t.asset.powerKw}><input name="powerKw" type="number" step="0.01" defaultValue={asset?.powerKw ?? ""} className="input" /></Field>
      <div />
      <Field label={t.asset.installedAt}><input name="installedAt" type="date" defaultValue={toDateInput(asset?.installedAt)} className="input" /></Field>
      <Field label={t.asset.warrantyUntil}><input name="warrantyUntil" type="date" defaultValue={toDateInput(asset?.warrantyUntil)} className="input" /></Field>
      <Field label={t.account.notes} className="md:col-span-2"><input name="notes" defaultValue={asset?.notes ?? ""} className="input" /></Field>
      <div className="flex justify-end md:col-span-4"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}
