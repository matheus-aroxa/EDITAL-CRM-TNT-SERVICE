import { db } from "./db";
import { getFollowUpDays } from "./settings";

export async function notify(userId: string | null | undefined, title: string, body?: string, link?: string) {
  if (!userId) return;
  await db.notification.create({ data: { userId, title, body, link } });
}

/**
 * Cria avisos para prazos que entraram na janela de lembrete (vencimento - N dias).
 * Cada prazo gera aviso uma única vez (campo `notified`). Sem responsável, avisa os administradores.
 * É chamada ao navegar e também pela rota /api/cron (para agendar diariamente na hospedagem).
 */
export async function generateDeadlineNotifications() {
  const now = new Date();
  const pending = await db.deadline.findMany({
    where: { done: false, notified: false, dueDate: { lte: new Date(now.getTime() + 90 * 86400000) } },
    include: { account: { select: { name: true } } },
    take: 200,
  });
  const due = pending.filter((d) => d.dueDate.getTime() - d.remindDaysBefore * 86400000 <= now.getTime());
  if (!due.length) return 0;

  const admins = await db.user.findMany({ where: { role: "ADMIN", active: true }, select: { id: true } });
  for (const d of due) {
    const targets = d.assignedToId ? [d.assignedToId] : admins.map((a) => a.id);
    const when = new Intl.DateTimeFormat("it-IT").format(d.dueDate);
    for (const userId of targets) {
      await db.notification.create({
        data: {
          userId,
          title: `⏰ ${d.title}`,
          body: `${d.account?.name ? d.account.name + " · " : ""}${when}`,
          link: "/deadlines",
        },
      });
    }
    await db.deadline.update({ where: { id: d.id }, data: { notified: true } });
  }
  return due.length;
}

/**
 * Follow-up de orçamento (escopo 3.8): orçamento enviado há N dias, ainda sem aceite nem recusa,
 * gera UM aviso ao responsável da oportunidade. N vem de FOLLOWUP_DAYS (padrão 7).
 */
export async function generateQuoteFollowUps() {
  const days = await getFollowUpDays();
  const limit = new Date(Date.now() - days * 86400000);
  const quotes = await db.quote.findMany({
    where: { status: "SENT", sentAt: { lte: limit }, followUpNotifiedAt: null, opportunity: { stage: { notIn: ["WON", "LOST"] } } },
    include: { opportunity: { select: { id: true, code: true, title: true, ownerId: true, account: { select: { name: true } } } } },
    take: 200,
  });
  if (!quotes.length) return 0;
  const admins = await db.user.findMany({ where: { role: "ADMIN", active: true }, select: { id: true } });
  for (const q of quotes) {
    const owner = q.opportunity.ownerId ?? q.createdById;
    const targets = owner ? [owner] : admins.map((a) => a.id);
    for (const userId of targets) {
      await db.notification.create({
        data: {
          userId,
          title: `📨 Follow-up offerta ${q.number} v${q.version}`,
          // dias reais desde o envio, não o prazo configurado (DEF-10)
          body: `${q.opportunity.account.name} · ${q.opportunity.title} · inviata il ${new Intl.DateTimeFormat("it-IT").format(q.sentAt!)} (${Math.floor((Date.now() - q.sentAt!.getTime()) / 86400000)} giorni fa), senza risposta`,
          link: `/quotes/${q.id}`,
        },
      });
    }
    await db.quote.update({ where: { id: q.id }, data: { followUpNotifiedAt: new Date() } });
  }
  return quotes.length;
}
