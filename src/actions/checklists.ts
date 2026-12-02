"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, req } from "@/lib/forms";

/** Aplica um modelo de checklist a uma atividade ou oportunidade (copia os itens) */
export async function applyChecklist(fd: FormData) {
  const s = await requireWrite("activities");
  const tpl = await db.checklistTemplate.findUniqueOrThrow({ where: { id: req(fd, "templateId") } });
  const activityId = str(fd, "activityId");
  const opportunityId = str(fd, "opportunityId");
  const c = await db.checklist.create({
    data: { title: tpl.name, activityId, opportunityId, items: { create: tpl.items.map((label, order) => ({ label, order })) } },
  });
  await audit(s.userId, "CREATE", "Checklist", c.id);
  revalidatePath(str(fd, "path") ?? "/");
}

export async function toggleChecklistItem(id: string, path: string) {
  await requireWrite("activities");
  const it = await db.checklistItem.findUniqueOrThrow({ where: { id } });
  await db.checklistItem.update({ where: { id }, data: { done: !it.done } });
  revalidatePath(path);
}

export async function deleteChecklist(id: string, path: string) {
  const s = await requireWrite("activities");
  await db.checklist.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Checklist", id);
  revalidatePath(path);
}

// ── modelos (Configurações) ──

export async function saveChecklistTemplate(id: string | null, fd: FormData) {
  const s = await requireWrite("templates");
  const data = { name: req(fd, "name"), items: (str(fd, "items") ?? "").split("\n").map((x) => x.trim()).filter(Boolean) };
  const tpl = id ? await db.checklistTemplate.update({ where: { id }, data }) : await db.checklistTemplate.create({ data });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "ChecklistTemplate", tpl.id);
  revalidatePath("/settings");
}

export async function deleteChecklistTemplate(id: string) {
  const s = await requireWrite("templates");
  await db.checklistTemplate.delete({ where: { id } });
  await audit(s.userId, "DELETE", "ChecklistTemplate", id);
  revalidatePath("/settings");
}
