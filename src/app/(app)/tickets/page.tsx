import Link from "next/link";
import { Plus, Download } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { userOptions, enumOptions } from "@/lib/lookups";
import { date } from "@/lib/format";
import { TICKET_TYPES, TICKET_STATUSES, PRIORITIES } from "@/lib/constants";
import { PageHeader, Badge, Empty, ticketTone, priorityTone } from "@/components/ui";
import Select from "@/components/select";

export default async function TicketsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await requireSession();
  const { t } = await getDict();
  const where: Prisma.TicketWhereInput = {};
  if (!sp.status) where.status = { in: ["OPEN", "IN_PROGRESS", "WAITING"] };
  else if (sp.status !== "all") where.status = sp.status as Prisma.TicketWhereInput["status"];
  if (sp.type) where.type = sp.type as Prisma.TicketWhereInput["type"];
  if (sp.priority) where.priority = sp.priority as Prisma.TicketWhereInput["priority"];
  if (sp.user) where.assignedToId = sp.user;
  if (sp.q) where.OR = [{ title: { contains: sp.q, mode: "insensitive" } }, { account: { name: { contains: sp.q, mode: "insensitive" } } }];

  const [rows, users] = await Promise.all([
    db.ticket.findMany({ where, orderBy: [{ priority: "desc" }, { createdAt: "asc" }], include: { account: { select: { id: true, name: true } }, asset: { select: { name: true } }, assignedTo: { select: { name: true } } } }),
    userOptions(),
  ]);
  const now = Date.now();

  return (
    <>
      <PageHeader title={t.ticket.title} subtitle={`${rows.length}`}>
        <a href="/api/export/tickets" className="btn-secondary"><Download size={15} /> CSV</a>
        {canWrite(s.role, "tickets") && <Link href="/tickets/new" className="btn-primary"><Plus size={15} /> {t.ticket.new}</Link>}
      </PageHeader>
      <form className="card mb-4 grid grid-cols-2 gap-3 p-3 md:grid-cols-6">
        <input name="q" defaultValue={sp.q} placeholder={`${t.app.search}...`} className="input md:col-span-2" />
        <select name="status" defaultValue={sp.status ?? ""} className="input">
          <option value="">{t.dashboard.openTickets}</option>
          <option value="all">{t.ticket.status}: {t.app.all}</option>
          {TICKET_STATUSES.map((x) => <option key={x} value={x}>{t.ticketStatus[x]}</option>)}
        </select>
        <Select name="type" defaultValue={sp.type} emptyLabel={`${t.ticket.type}: ${t.app.all}`} options={enumOptions(TICKET_TYPES, t.ticketType)} />
        <Select name="priority" defaultValue={sp.priority} emptyLabel={`${t.ticket.priority}: ${t.app.all}`} options={enumOptions(PRIORITIES, t.priority)} />
        <div className="flex gap-2"><Select name="user" defaultValue={sp.user} emptyLabel={`${t.activity.assignedTo}: ${t.app.all}`} options={users} /><button className="btn-secondary">{t.app.filter}</button></div>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>{t.ticket.code}</th><th>{t.ticket.name}</th><th>{t.opportunity.account}</th><th>{t.ticket.asset}</th><th>{t.ticket.type}</th><th>{t.ticket.priority}</th><th>{t.ticket.status}</th><th>{t.activity.assignedTo}</th><th>{t.document.date}</th></tr></thead>
          <tbody>
            {rows.map((k) => {
              const age = Math.floor((now - k.createdAt.getTime()) / 86400000);
              return (
                <tr key={k.id}>
                  <td className="text-slate-400">#{k.code}</td>
                  <td><Link href={`/tickets/${k.id}`} className="font-medium link">{k.title}</Link></td>
                  <td><Link href={`/accounts/${k.account.id}`} className="hover:underline">{k.account.name}</Link></td>
                  <td>{k.asset?.name ?? "—"}</td>
                  <td>{t.ticketType[k.type]}</td>
                  <td><Badge tone={priorityTone[k.priority]}>{t.priority[k.priority]}</Badge></td>
                  <td><Badge tone={ticketTone[k.status]}>{t.ticketStatus[k.status]}</Badge></td>
                  <td>{k.assignedTo?.name ?? "—"}</td>
                  <td className="whitespace-nowrap">{date(k.createdAt)} <span className="text-xs text-slate-400">({age} d)</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>{t.app.noData}</Empty>}
      </div>
    </>
  );
}
