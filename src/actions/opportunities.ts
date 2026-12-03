"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { OpportunityStage } from "@prisma/client";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { str, req, num, int, dateVal, oneOf } from "@/lib/forms";
import { STAGES, PRIORITIES } from "@/lib/constants";


function oppData(fd: FormData) {
  return {
    title: req(fd, "title"),
    description: str(fd, "description"),
    priority: oneOf(fd, "priority", PRIORITIES, "MEDIUM"),
    estimatedValue: num(fd, "estimatedValue"),
    probability: int(fd, "probability"),
    expectedCloseDate: dateVal(fd, "expectedCloseDate"),
    accountId: req(fd, "accountId"),
    contactId: str(fd, "contactId"),
    siteId: str(fd, "siteId"),
    categoryId: str(fd, "categoryId"),
    ownerId: str(fd, "ownerId"),
  };
}

export async function createOpportunity(fd: FormData) {
  const s = await requireWrite("opportunities");
  const data = oppData(fd);
  const o = await db.opportunity.create({
    data: { ...data, stageHistory: { create: { toStage: "NEW", changedById: s.userId } } },
  });
  await audit(s.userId, "CREATE", "Opportunity", o.id, { title: o.title });
  // atribuição de responsável gera aviso (workflow de tomada de responsabilidade)
  if (o.ownerId && o.ownerId !== s.userId) await notify(o.ownerId, `📥 #${o.code} ${o.title}`, s.name, `/opportunities/${o.id}`);
  redirect(`/opportunities/${o.id}`);
}

export async function updateOpportunity(id: string, fd: FormData) {
  const s = await requireWrite("opportunities");
  const before = await db.opportunity.findUniqueOrThrow({ where: { id }, select: { ownerId: true } });
  const o = await db.opportunity.update({ where: { id }, data: oppData(fd) });
  await audit(s.userId, "UPDATE", "Opportunity", id);
  if (o.ownerId && o.ownerId !== before.ownerId && o.ownerId !== s.userId) await notify(o.ownerId, `📥 #${o.code} ${o.title}`, s.name, `/opportunities/${o.id}`);
  redirect(`/opportunities/${id}`);
}

/**
 * Mudança de fase no funil. Regras de avanço:
 *  - registra histórico (base do relatório de tempos)
 *  - ganho/perda fecham a oportunidade; perda exige motivo
 *  - ganho converte o prospect em cliente automaticamente
 *  - entrar em "Vistoria" sem vistoria agendada cria uma atividade de vistoria para o responsável
 */
export async function moveStage(id: string, stage: OpportunityStage, lostReason?: string | null) {
  const s = await requireWrite("opportunities");
  const o = await db.opportunity.findUniqueOrThrow({ where: { id }, include: { account: true, activities: { where: { type: "INSPECTION" } } } });
  if (o.stage === stage) return;
  // escopo 3.5: perda exige motivo (verificado aqui, não só na tela)
  const reason = lostReason?.trim() || null;
  if (stage === "LOST" && !reason) throw new Error("Indicare il motivo della perdita");
  const closed = stage === "WON" || stage === "LOST";

  await db.$transaction(async (tx) => {
    await tx.opportunity.update({
      where: { id },
      data: {
        stage,
        stageChangedAt: new Date(),
        closedAt: closed ? new Date() : null,
        lostReason: stage === "LOST" ? reason : null,
        probability: stage === "WON" ? 100 : stage === "LOST" ? 0 : o.probability,
      },
    });
    await tx.stageHistory.create({ data: { opportunityId: id, fromStage: o.stage, toStage: stage, changedById: s.userId } });
    if (stage === "WON" && o.account.type === "PROSPECT") {
      await tx.account.update({ where: { id: o.accountId }, data: { type: "CUSTOMER" } });
    }
    if (stage === "INSPECTION" && o.activities.length === 0) {
      const start = new Date(Date.now() + 2 * 86400000);
      start.setHours(9, 0, 0, 0);
      await tx.activity.create({
        data: { type: "INSPECTION", title: `Sopralluogo – ${o.account.name}`, startAt: start, assignedToId: o.ownerId, accountId: o.accountId, siteId: o.siteId, opportunityId: id },
      });
    }
  });
  await audit(s.userId, "UPDATE", "Opportunity", id, { stage: [o.stage, stage] });
  if (o.ownerId && o.ownerId !== s.userId) await notify(o.ownerId, `#${o.code} ${o.title}`, `${o.stage} → ${stage}`, `/opportunities/${id}`);
  revalidatePath("/pipeline");
  revalidatePath(`/opportunities/${id}`);
}

export async function moveStageForm(id: string, fd: FormData) {
  const stage = oneOf(fd, "stage", STAGES, "NEW");
  await moveStage(id, stage, str(fd, "lostReason"));
}

export async function deleteOpportunity(id: string) {
  const s = await requireWrite("opportunities");
  const o = await db.opportunity.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Opportunity", id, { title: o.title });
  redirect("/opportunities");
}
