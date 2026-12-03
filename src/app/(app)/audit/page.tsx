import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { userOptions } from "@/lib/lookups";
import { dateTime } from "@/lib/format";
import { PageHeader, Badge, Empty, type Tone } from "@/components/ui";
import Select from "@/components/select";

const actionTone: Record<string, Tone> = { CREATE: "green", UPDATE: "blue", DELETE: "red", LOGIN: "gray", LOGOUT: "gray", EXPORT: "violet", SEND: "teal" };

// Registro de atividades (Fase 5): trilha de auditoria, visível só para administradores
export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = await requireSession();
  if (!canWrite(s.role, "audit")) redirect("/");
  const sp = await searchParams;
  const { t } = await getDict();
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const where: Prisma.AuditLogWhereInput = {};
  if (sp.user) where.userId = sp.user;
  if (sp.action) where.action = sp.action;
  if (sp.entity) where.entity = sp.entity;
  const [rows, total, users, entities] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 100, take: 100, include: { user: { select: { name: true } } } }),
    db.auditLog.count({ where }),
    userOptions(),
    db.auditLog.findMany({ distinct: ["entity"], select: { entity: true }, orderBy: { entity: "asc" } }),
  ]);
  const qs = (p: number) => "?" + new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) as Record<string, string>), page: String(p) }).toString();

  return (
    <>
      <PageHeader title={t.nav.audit} subtitle={`${total}`} />
      <form className="card mb-4 flex flex-wrap gap-2 p-3">
        <div className="w-48"><Select name="user" defaultValue={sp.user} emptyLabel={`${t.audit.who}: ${t.app.all}`} options={users} /></div>
        <div className="w-40"><Select name="action" defaultValue={sp.action} emptyLabel={`${t.audit.action}: ${t.app.all}`} options={Object.keys(actionTone).map((a) => ({ value: a, label: a }))} /></div>
        <div className="w-48"><Select name="entity" defaultValue={sp.entity} emptyLabel={`${t.audit.entity}: ${t.app.all}`} options={entities.map((e) => ({ value: e.entity, label: e.entity }))} /></div>
        <button className="btn-secondary">{t.app.filter}</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>{t.audit.when}</th><th>{t.audit.who}</th><th>{t.audit.action}</th><th>{t.audit.entity}</th><th>{t.audit.details}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{dateTime(r.createdAt)}</td>
                <td>{r.user?.name ?? "—"}</td>
                <td><Badge tone={actionTone[r.action] ?? "gray"}>{r.action}</Badge></td>
                <td>{r.entity} <span className="text-xs text-slate-400">{r.entityId?.slice(-8)}</span></td>
                <td className="max-w-md truncate font-mono text-xs text-slate-500">{r.details ? JSON.stringify(r.details) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>{t.app.noData}</Empty>}
      </div>
      <div className="mt-3 flex justify-end gap-2">
        {page > 1 && <a href={qs(page - 1)} className="btn-secondary">←</a>}
        {page * 100 < total && <a href={qs(page + 1)} className="btn-secondary">→</a>}
      </div>
    </>
  );
}
