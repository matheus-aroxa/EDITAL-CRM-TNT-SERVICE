"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, req, oneOf, dateVal } from "@/lib/forms";

const TYPES = ["EMAIL", "CALL", "MEETING", "LETTER", "OTHER"] as const;

function refresh(accountId: string | null, opportunityId: string | null) {
  if (accountId) revalidatePath(`/accounts/${accountId}`);
  if (opportunityId) revalidatePath(`/opportunities/${opportunityId}`);
}

/** Registra manualmente um contato com o cliente (telefonema, reunião, e-mail recebido...) */
export async function logCommunication(fd: FormData) {
  const s = await requireWrite("communications");
  const accountId = str(fd, "accountId");
  const opportunityId = str(fd, "opportunityId");
  const c = await db.communication.create({
    data: {
      type: oneOf(fd, "type", TYPES, "OTHER"),
      direction: oneOf(fd, "direction", ["INBOUND", "OUTBOUND"] as const, "OUTBOUND"),
      subject: req(fd, "subject"),
      body: str(fd, "body"),
      at: dateVal(fd, "at") ?? new Date(),
      contactId: str(fd, "contactId"),
      accountId, opportunityId, userId: s.userId,
    },
  });
  await audit(s.userId, "CREATE", "Communication", c.id);
  refresh(accountId, opportunityId);
}

/**
 * Escopo 6.1: o e-mail é escrito no programa de e-mail do próprio usuário (link mailto:).
 * Esta ação só registra a comunicação no histórico do cliente, no momento em que ele é aberto.
 */
export async function logEmail(fd: FormData) {
  const s = await requireWrite("communications");
  const accountId = str(fd, "accountId");
  const opportunityId = str(fd, "opportunityId");
  const to = req(fd, "to");
  const contact = await db.contact.findFirst({ where: { email: to, ...(accountId ? { accountId } : {}) }, select: { id: true } });
  const c = await db.communication.create({
    data: { type: "EMAIL", direction: "OUTBOUND", subject: req(fd, "subject"), body: str(fd, "body"), toEmail: to, accountId, opportunityId, contactId: contact?.id, userId: s.userId },
  });
  await audit(s.userId, "CREATE", "Communication", c.id, { email: true });
  refresh(accountId, opportunityId);
  return { ok: true };
}
