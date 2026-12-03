"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { str, req, oneOf } from "@/lib/forms";
import { TICKET_TYPES, TICKET_STATUSES, PRIORITIES } from "@/lib/constants";

export async function saveTicket(id: string | null, fd: FormData) {
  const s = await requireWrite("tickets");
  const data = {
    title: req(fd, "title"),
    description: str(fd, "description"),
    type: oneOf(fd, "type", TICKET_TYPES, "ASSISTANCE"),
    priority: oneOf(fd, "priority", PRIORITIES, "MEDIUM"),
    accountId: req(fd, "accountId"),
    siteId: str(fd, "siteId"),
    assetId: str(fd, "assetId"),
    assignedToId: str(fd, "assignedToId"),
  };
  const before = id ? await db.ticket.findUnique({ where: { id }, select: { assignedToId: true } }) : null;
  const k = id ? await db.ticket.update({ where: { id }, data }) : await db.ticket.create({ data });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "Ticket", k.id);
  if (k.assignedToId && k.assignedToId !== s.userId && k.assignedToId !== before?.assignedToId) {
    await notify(k.assignedToId, `🔧 #${k.code} ${k.title}`, s.name, `/tickets/${k.id}`);
  }
  redirect(`/tickets/${k.id}`);
}

/** Workflow do chamado: Aberto → Em andamento → Aguardando → Resolvido → Fechado (resolver registra a data) */
export async function setTicketStatus(id: string, fd: FormData) {
  const s = await requireWrite("tickets");
  const status = oneOf(fd, "status", TICKET_STATUSES, "OPEN");
  const resolved = status === "RESOLVED" || status === "CLOSED";
  const prev = await db.ticket.findUniqueOrThrow({ where: { id } });
  const resolution = str(fd, "resolution") ?? prev.resolution;
  // escopo 5.1: resolver ou fechar exige descrever a solução
  if (resolved && !resolution) throw new Error("Descrivere la soluzione per chiudere la richiesta");
  await db.ticket.update({
    where: { id },
    data: { status, resolution, resolvedAt: resolved ? prev.resolvedAt ?? new Date() : null },
  });
  await audit(s.userId, "UPDATE", "Ticket", id, { status: [prev.status, status] });
  revalidatePath(`/tickets/${id}`);
}

export async function deleteTicket(id: string) {
  const s = await requireWrite("tickets");
  await db.ticket.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Ticket", id);
  redirect("/tickets");
}
