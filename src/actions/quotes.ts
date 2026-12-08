"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, req, dateVal } from "@/lib/forms";
import { moveStage } from "./opportunities";

/**
 * Cria um orçamento novo ou uma nova versão: copia os itens da última versão e marca as anteriores
 * (ainda não aceitas/recusadas) como "substituídas". Assim o histórico de propostas fica preservado.
 */
export async function createQuoteVersion(opportunityId: string) {
  const s = await requireWrite("quotes");
  const opp = await db.opportunity.findUniqueOrThrow({ where: { id: opportunityId } });
  const last = await db.quote.findFirst({ where: { opportunityId }, orderBy: { version: "desc" }, include: { items: true } });
  const version = (last?.version ?? 0) + 1;
  const year = new Date().getFullYear();

  const q = await db.$transaction(async (tx) => {
    if (last) await tx.quote.updateMany({ where: { opportunityId, status: { in: ["DRAFT", "SENT"] } }, data: { status: "SUPERSEDED" } });
    return tx.quote.create({
      data: {
        opportunityId,
        version,
        number: last?.number ?? `OFF-${year}-${String(opp.code).padStart(3, "0")}`,
        title: last?.title ?? opp.title,
        total: last?.total ?? 0,
        notes: last?.notes,
        validUntil: new Date(Date.now() + 30 * 86400000),
        createdById: s.userId,
        items: { create: (last?.items ?? []).map(({ description, quantity, unitPrice, order }) => ({ description, quantity, unitPrice, order })) },
      },
    });
  });
  await audit(s.userId, "CREATE", "Quote", q.id, { version });
  // abrir um orçamento leva a oportunidade para "Elaboração da proposta", se ainda estiver antes
  if (["NEW", "QUALIFIED", "INSPECTION", "DATA_COLLECTION"].includes(opp.stage)) await moveStage(opportunityId, "PROPOSAL");
  redirect(`/quotes/${q.id}`);
}

export async function saveQuote(id: string, fd: FormData) {
  const s = await requireWrite("quotes");
  const descriptions = fd.getAll("item_description").map(String);
  const quantities = fd.getAll("item_quantity").map((v) => Number(String(v).replace(",", ".")) || 0);
  const prices = fd.getAll("item_unitPrice").map((v) => Number(String(v).replace(",", ".")) || 0);
  const items = descriptions
    .map((description, i) => ({ description: description.trim(), quantity: quantities[i] ?? 1, unitPrice: prices[i] ?? 0, order: i }))
    .filter((i) => i.description);
  const total = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  await db.$transaction([
    db.quoteItem.deleteMany({ where: { quoteId: id } }),
    db.quote.update({
      where: { id },
      data: { title: req(fd, "title"), notes: str(fd, "notes"), validUntil: dateVal(fd, "validUntil"), total, items: { create: items } },
    }),
  ]);
  await audit(s.userId, "UPDATE", "Quote", id, { total });
  revalidatePath(`/quotes/${id}`);
}

/** Mudança de situação com regras: enviado → negociação; aceito → ganho; recusado → mantém a oportunidade aberta */
export async function setQuoteStatus(id: string, status: "SENT" | "ACCEPTED" | "REJECTED") {
  const s = await requireWrite("quotes");
  const q = await db.quote.update({ where: { id }, data: { status, sentAt: status === "SENT" ? new Date() : undefined }, include: { opportunity: true } });
  await audit(s.userId, "UPDATE", "Quote", id, { status });
  if (status === "SENT" && ["NEW", "QUALIFIED", "INSPECTION", "DATA_COLLECTION", "PROPOSAL"].includes(q.opportunity.stage)) await moveStage(q.opportunityId, "NEGOTIATION");
  if (status === "ACCEPTED") {
    await db.opportunity.update({ where: { id: q.opportunityId }, data: { estimatedValue: q.total } });
    await moveStage(q.opportunityId, "WON");
  }
  revalidatePath(`/quotes/${id}`);
}

export async function deleteQuote(id: string) {
  const s = await requireWrite("quotes");
  const target = await db.quote.findUniqueOrThrow({ where: { id } });
  const latest = await db.quote.findFirst({ where: { opportunityId: target.opportunityId }, orderBy: { version: "desc" } });
  // só a versão mais recente pode ser excluída, para não abrir buracos no histórico (DEF-09)
  if (latest && latest.id !== id) throw new Error("Si può eliminare solo l'ultima versione dell'offerta");
  const q = await db.$transaction(async (tx) => {
    const deleted = await tx.quote.delete({ where: { id } });
    // a versão anterior volta ao estado que tinha antes de ser substituída: Inviata se já tinha sido enviada, senão Bozza
    const prev = await tx.quote.findFirst({ where: { opportunityId: deleted.opportunityId, status: "SUPERSEDED" }, orderBy: { version: "desc" } });
    if (prev) await tx.quote.update({ where: { id: prev.id }, data: { status: prev.sentAt ? "SENT" : "DRAFT" } });
    return deleted;
  });
  await audit(s.userId, "DELETE", "Quote", id);
  redirect(`/opportunities/${q.opportunityId}`);
}
