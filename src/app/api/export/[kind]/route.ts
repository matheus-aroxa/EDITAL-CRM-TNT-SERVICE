import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { accountWhere, opportunityWhere } from "@/lib/filters";
import { getSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getDict } from "@/i18n";
import { toCsv, csvResponse } from "@/lib/csv";

// Exportação CSV das listas principais (oportunidades, clientes, chamados, prazos, atividades)
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const s = await getSession();
  if (!s) return new Response("Unauthorized", { status: 401 });
  const { kind } = await params;
  const sp = req.nextUrl.searchParams;
  const { t } = await getDict();
  // datas e horas no mesmo fuso usado pela tela (o do servidor), e não em UTC (DEF-20); formato AAAA-MM-DD reconhecido pelo Excel
  const d = (x?: Date | null) => (x ? new Intl.DateTimeFormat("sv-SE").format(x) : "");
  const dt = (x?: Date | null) => (x ? new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(x) : "");
  const filters = Object.fromEntries(sp.entries());
  await audit(s.userId, "EXPORT", kind);

  if (kind === "opportunities") {
    const where = opportunityWhere(filters);
    const rows = await db.opportunity.findMany({ where, include: { account: true, owner: true }, orderBy: { code: "asc" } });
    return csvResponse("opportunities", toCsv(
      [t.opportunity.code, t.opportunity.name, t.opportunity.account, t.opportunity.stage, t.opportunity.priority, t.opportunity.estimatedValue, t.opportunity.probability, t.opportunity.expectedCloseDate, t.opportunity.owner, t.csv.createdAt, t.csv.closedAt],
      rows.map((o) => [o.code, o.title, o.account.name, t.stage[o.stage], t.priority[o.priority], o.estimatedValue?.toString().replace(".", ","), o.probability, d(o.expectedCloseDate), o.owner?.name, d(o.createdAt), d(o.closedAt)]),
    ));
  }
  if (kind === "accounts") {
    const where = accountWhere(filters);
    const rows = await db.account.findMany({ where, include: { sector: true, channel: true, owner: true, contacts: { where: { isPrimary: true } } }, orderBy: { name: "asc" } });
    return csvResponse("accounts", toCsv(
      [t.account.name, t.account.type, t.account.vatNumber, t.account.email, t.account.phone, t.account.city, t.account.province, t.account.sector, t.account.channel, t.account.owner, t.account.contacts],
      rows.map((a) => [a.name, t.accountType[a.type], a.vatNumber, a.email, a.phone, a.city, a.province, a.sector?.label, a.channel?.label, a.owner?.name, a.contacts[0] ? `${a.contacts[0].firstName} ${a.contacts[0].lastName ?? ""}` : ""]),
    ));
  }
  if (kind === "tickets") {
    const rows = await db.ticket.findMany({ include: { account: true, assignedTo: true }, orderBy: { code: "asc" } });
    return csvResponse("tickets", toCsv(
      [t.ticket.code, t.ticket.name, t.opportunity.account, t.ticket.type, t.ticket.status, t.ticket.priority, t.activity.assignedTo, t.csv.createdAt, t.csv.resolvedAt],
      rows.map((k) => [k.code, k.title, k.account.name, t.ticketType[k.type], t.ticketStatus[k.status], t.priority[k.priority], k.assignedTo?.name, d(k.createdAt), d(k.resolvedAt)]),
    ));
  }
  if (kind === "deadlines") {
    const rows = await db.deadline.findMany({ include: { account: true, assignedTo: true }, orderBy: { dueDate: "asc" } });
    return csvResponse("deadlines", toCsv(
      [t.deadline.name, t.deadline.type, t.deadline.dueDate, t.opportunity.account, t.activity.assignedTo, t.deadline.done],
      rows.map((x) => [x.title, t.deadlineType[x.type], d(x.dueDate), x.account?.name, x.assignedTo?.name, x.done ? t.app.yes : t.app.no]),
    ));
  }
  if (kind === "activities") {
    const rows = await db.activity.findMany({ include: { account: true, assignedTo: true }, orderBy: { startAt: "asc" } });
    return csvResponse("activities", toCsv(
      [t.activity.name, t.activity.type, t.activity.status, t.activity.startAt, t.opportunity.account, t.activity.assignedTo, t.activity.outcome],
      rows.map((a) => [a.title, t.activityType[a.type], t.activityStatus[a.status], dt(a.startAt), a.account?.name, a.assignedTo?.name, a.outcome]),
    ));
  }
  return new Response("Not found", { status: 404 });
}
