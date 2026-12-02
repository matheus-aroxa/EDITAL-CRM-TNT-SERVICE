"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, req, oneOf, dateVal } from "@/lib/forms";
import { sendMail } from "@/lib/mail";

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

/** Envia e-mail (se houver SMTP) e sempre registra no histórico */
export async function sendEmail(_prev: { ok?: boolean; sent?: boolean } | undefined, fd: FormData) {
  const s = await requireWrite("communications");
  const accountId = str(fd, "accountId");
  const opportunityId = str(fd, "opportunityId");
  const to = req(fd, "to");
  const subject = req(fd, "subject");
  const body = req(fd, "body");
  let sent = false;
  try {
    sent = await sendMail(to, subject, body);
  } catch (e) {
    console.error("smtp", e);
  }
  const contact = await db.contact.findFirst({ where: { email: to, ...(accountId ? { accountId } : {}) }, select: { id: true } });
  const c = await db.communication.create({
    data: { type: "EMAIL", direction: "OUTBOUND", subject, body, toEmail: to, accountId, opportunityId, contactId: contact?.id, userId: s.userId },
  });
  await audit(s.userId, "SEND", "Communication", c.id, { to, smtp: sent });
  refresh(accountId, opportunityId);
  return { ok: true, sent };
}
