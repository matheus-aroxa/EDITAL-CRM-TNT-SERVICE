import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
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
  const d = (x?: Date | null) => (x ? x.toISOString().slice(0, 10) : "");
  await audit(s.userId, "EXPORT", kind);

  if (kind === "opportunities") {
    const where: Prisma.OpportunityWhereInput = {};
    const stage = sp.get("stage");
    if (stage === "open") where.stage = { notIn: ["WON", "LOST"] };
    else if (stage) where.stage = stage as Prisma.OpportunityWhereInput["stage"];
    if (sp.get("owner")) where.ownerId = sp.get("owner")!;
    if (sp.get("priority")) where.priority = sp.get("priority") as Prisma.OpportunityWhereInput["priority"];
    const rows = await db.opportunity.findMany({ where, include: { account: true, owner: true }, orderBy: { code: "asc" } });
    return csvResponse("opportunities", toCsv(
      [t.opportunity.code, t.opportunity.name, t.opportunity.account, t.opportunity.stage, t.opportunity.priority, t.opportunity.estimatedValue, t.opportunity.probability, t.opportunity.expectedCloseDate, t.opportunity.owner, "created", "closed"],
      rows.map((o) => [o.code, o.title, o.account.name, t.stage[o.stage], t.priority[o.priority], o.estimatedValue?.toString().replace(".", ","), o.probability, d(o.expectedCloseDate), o.owner?.name, d(o.createdAt), d(o.closedAt)]),
    ));
  }
  if (kind === "accounts") {
    const where: Prisma.AccountWhereInput = {};
    if (sp.get("type")) where.type = sp.get("type") as Prisma.AccountWhereInput["type"];
    if (sp.get("sector")) where.sectorId = sp.get("sector")!;
    if (sp.get("channel")) where.channelId = sp.get("channel")!;
    if (sp.get("q")) where.name = { contains: sp.get("q")!, mode: "insensitive" };
    const rows = await db.account.findMany({ where, include: { sector: true, channel: true, owner: true, contacts: { where: { isPrimary: true } } }, orderBy: { name: "asc" } });
    return csvResponse("accounts", toCsv(
      [t.account.name, t.account.type, t.account.vatNumber, t.account.email, t.account.phone, t.account.city, t.account.province, t.account.sector, t.account.channel, t.account.owner, t.account.contacts],
      rows.map((a) => [a.name, t.accountType[a.type], a.vatNumber, a.email, a.phone, a.city, a.province, a.sector?.label, a.channel?.label, a.owner?.name, a.contacts[0] ? `${a.contacts[0].firstName} ${a.contacts[0].lastName ?? ""}` : ""]),
    ));
  }
  if (kind === "tickets") {
    const rows = await db.ticket.findMany({ include: { account: true, assignedTo: true }, orderBy: { code: "asc" } });
    return csvResponse("tickets", toCsv(
      [t.ticket.code, t.ticket.name, t.opportunity.account, t.ticket.type, t.ticket.status, t.ticket.priority, t.activity.assignedTo, "created", "resolved"],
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
      rows.map((a) => [a.title, t.activityType[a.type], t.activityStatus[a.status], a.startAt.toISOString().slice(0, 16).replace("T", " "), a.account?.name, a.assignedTo?.name, a.outcome]),
    ));
  }
  return new Response("Not found", { status: 404 });
}
