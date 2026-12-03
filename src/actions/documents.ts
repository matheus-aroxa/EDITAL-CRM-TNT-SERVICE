"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, oneOf } from "@/lib/forms";

const CATS = ["QUOTE", "MINUTES", "TECH_SHEET", "INSPECTION", "COMMUNICATION", "CONTRACT", "OTHER"] as const;
const MAX = 5 * 1024 * 1024; // escopo 4.9

export async function uploadDocument(fd: FormData) {
  const s = await requireWrite("documents");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("File obbligatorio");
  if (file.size > MAX) throw new Error("File superiore a 5 MB");

  let accountId = str(fd, "accountId");
  const opportunityId = str(fd, "opportunityId");
  const ticketId = str(fd, "ticketId");
  const siteId = str(fd, "siteId");
  // todo documento fica também no dossiê do cliente: herda o cliente da oportunidade/chamado
  if (!accountId && opportunityId) accountId = (await db.opportunity.findUnique({ where: { id: opportunityId }, select: { accountId: true } }))?.accountId ?? null;
  if (!accountId && ticketId) accountId = (await db.ticket.findUnique({ where: { id: ticketId }, select: { accountId: true } }))?.accountId ?? null;

  const doc = await db.document.create({
    data: {
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      category: oneOf(fd, "category", CATS, "OTHER"),
      content: Buffer.from(await file.arrayBuffer()),
      accountId, opportunityId, ticketId, siteId,
      uploadedById: s.userId,
    },
    select: { id: true },
  });
  await audit(s.userId, "CREATE", "Document", doc.id, { name: file.name });
  revalidatePath("/", "layout");
}

export async function deleteDocument(id: string) {
  const s = await requireWrite("documents");
  const d = await db.document.delete({ where: { id }, select: { name: true } });
  await audit(s.userId, "DELETE", "Document", id, { name: d.name });
  revalidatePath("/", "layout");
}
