import clsx from "clsx";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { markAllRead, openNotification } from "@/actions/notifications";
import { PageHeader, Card, Empty } from "@/components/ui";

export default async function NotificationsPage() {
  const s = await requireSession();
  const { t } = await getDict();
  const rows = await db.notification.findMany({ where: { userId: s.userId }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageHeader title={t.notification.title}>
        <form action={markAllRead}><button className="btn-secondary">{t.notification.markAllRead}</button></form>
      </PageHeader>
      <Card bodyClass="p-0">
        {rows.length === 0 ? <Empty>{t.notification.empty}</Empty> : (
          <ul className="divide-y divide-slate-100">
            {rows.map((n) => (
              <li key={n.id}>
                <form action={openNotification.bind(null, n.id)}>
                  <button className={clsx("flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50", !n.read && "bg-brand-50/60")}>
                    <span className={clsx("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand-500")} />
                    <span>
                      <span className={clsx("block text-sm", !n.read && "font-semibold")}>{n.title}</span>
                      {n.body && <span className="block text-sm text-slate-500">{n.body}</span>}
                      <span className="block text-xs text-slate-400">{dateTime(n.createdAt)}</span>
                    </span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
