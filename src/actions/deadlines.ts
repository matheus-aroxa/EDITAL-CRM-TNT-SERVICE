"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, req, int, dateVal, oneOf } from "@/lib/forms";
import { DEADLINE_TYPES } from "@/lib/constants";

export async function saveDeadline(id: string | null, fd: FormData) {
  const s = await requireWrite("deadlines");
  const data = {
    title: req(fd, "title"),
    type: oneOf(fd, "type", DEADLINE_TYPES, "OTHER"),
    dueDate: dateVal(fd, "dueDate") ?? new Date(),
    remindDaysBefore: int(fd, "remindDaysBefore") ?? 7,
    recurrenceMonths: int(fd, "recurrenceMonths"),
    notes: str(fd, "notes"),
    accountId: str(fd, "accountId"),
    assetId: str(fd, "assetId"),
    assignedToId: str(fd, "assignedToId"),
    notified: false, // nova data → novo aviso
  };
  const d = id ? await db.deadline.update({ where: { id }, data }) : await db.deadline.create({ data });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "Deadline", d.id);
  revalidatePath("/deadlines");
}

/**
 * Concluir um prazo. Se ele é recorrente (ex.: manutenção anual), já cria a próxima ocorrência —
 * é isso que garante a continuidade do serviço sem depender da memória de alguém.
 */
export async function completeDeadline(id: string) {
  const s = await requireWrite("deadlines");
  const d = await db.deadline.update({ where: { id }, data: { done: true, doneAt: new Date() } });
  if (d.recurrenceMonths) {
    const next = new Date(d.dueDate);
    next.setMonth(next.getMonth() + d.recurrenceMonths);
    await db.deadline.create({
      data: { title: d.title, type: d.type, dueDate: next, remindDaysBefore: d.remindDaysBefore, recurrenceMonths: d.recurrenceMonths, notes: d.notes, accountId: d.accountId, siteId: d.siteId, assetId: d.assetId, assignedToId: d.assignedToId },
    });
  }
  await audit(s.userId, "UPDATE", "Deadline", id, { done: true });
  revalidatePath("/deadlines");
}

export async function deleteDeadline(id: string) {
  const s = await requireWrite("deadlines");
  await db.deadline.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Deadline", id);
  revalidatePath("/deadlines");
}
