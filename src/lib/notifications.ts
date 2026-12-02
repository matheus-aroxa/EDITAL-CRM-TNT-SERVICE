import { db } from "./db";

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
