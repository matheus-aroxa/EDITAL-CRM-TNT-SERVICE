"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { str, req, num, dateVal, oneOf, bool } from "@/lib/forms";
import { ACTIVITY_TYPES, ACTIVITY_STATUSES } from "@/lib/constants";
import { moveStage } from "./opportunities";

/** Dados técnicos coletados na vistoria (vão para o campo JSON `data`) */
function inspectionData(fd: FormData) {
  return {
    consumptionKwh: num(fd, "d_consumptionKwh"),
    availableAreaM2: num(fd, "d_availableAreaM2"),
    roofType: str(fd, "d_roofType"),
    orientation: str(fd, "d_orientation"),
    existingSystems: str(fd, "d_existingSystems"),
    photosTaken: bool(fd, "d_photosTaken"),
  };
}

async function resolveLinks(fd: FormData) {
  let accountId = str(fd, "accountId");
  const opportunityId = str(fd, "opportunityId");
  const ticketId = str(fd, "ticketId");
  // atividade sempre ligada ao cliente: herda da oportunidade/chamado se não informado
  if (!accountId && opportunityId) accountId = (await db.opportunity.findUnique({ where: { id: opportunityId }, select: { accountId: true } }))?.accountId ?? null;
  if (!accountId && ticketId) accountId = (await db.ticket.findUnique({ where: { id: ticketId }, select: { accountId: true } }))?.accountId ?? null;
  return { accountId, opportunityId, ticketId, siteId: str(fd, "siteId") };
}

export async function saveActivity(id: string | null, fd: FormData) {
  const s = await requireWrite("activities");
  const type = oneOf(fd, "type", ACTIVITY_TYPES, "OTHER");
  const data = {
    type,
    title: req(fd, "title"),
    status: oneOf(fd, "status", ACTIVITY_STATUSES, "PLANNED"),
    startAt: dateVal(fd, "startAt") ?? new Date(),
    endAt: dateVal(fd, "endAt"),
    outcome: str(fd, "outcome"),
    notes: str(fd, "notes"),
    assignedToId: str(fd, "assignedToId"),
    data: type === "INSPECTION" ? inspectionData(fd) : undefined,
    ...(await resolveLinks(fd)),
  };
  const before = id ? await db.activity.findUnique({ where: { id }, select: { assignedToId: true, status: true } }) : null;
  const a = id ? await db.activity.update({ where: { id }, data }) : await db.activity.create({ data });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "Activity", a.id);
  if (a.assignedToId && a.assignedToId !== s.userId && a.assignedToId !== before?.assignedToId) {
    await notify(a.assignedToId, `📅 ${a.title}`, new Intl.DateTimeFormat("it-IT", { dateStyle: "short", timeStyle: "short" }).format(a.startAt), `/agenda/${a.id}`);
  }
  if (a.status === "DONE" && before?.status !== "DONE") await afterDone(a.id);
  redirect(`/agenda/${a.id}`);
}

/** Regra de avanço: vistoria concluída numa oportunidade em "Vistoria" leva para "Coleta de dados" */
async function afterDone(id: string) {
  const a = await db.activity.findUniqueOrThrow({ where: { id }, include: { opportunity: true } });
  if (a.type === "INSPECTION" && a.opportunity?.stage === "INSPECTION") await moveStage(a.opportunity.id, "DATA_COLLECTION");
}

export async function completeActivity(id: string, fd: FormData) {
  const s = await requireWrite("activities");
  await db.activity.update({ where: { id }, data: { status: "DONE", outcome: str(fd, "outcome"), endAt: new Date() } });
  await audit(s.userId, "UPDATE", "Activity", id, { status: "DONE" });
  await afterDone(id);
  revalidatePath(`/agenda/${id}`);
}

export async function deleteActivity(id: string) {
  const s = await requireWrite("activities");
  await db.activity.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Activity", id);
  redirect("/agenda");
}
