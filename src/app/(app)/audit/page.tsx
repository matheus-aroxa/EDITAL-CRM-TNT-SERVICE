import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { userOptions } from "@/lib/lookups";
import { dateTime, money } from "@/lib/format";
import { PageHeader, Badge, Empty, type Tone } from "@/components/ui";
import Select from "@/components/select";

const actionTone: Record<string, Tone> = { CREATE: "green", UPDATE: "blue", DELETE: "red", LOGIN: "gray", LOGOUT: "gray", EXPORT: "violet", SEND: "teal" };

type Dict = Awaited<ReturnType<typeof getDict>>["t"];

// Traduz o valor de um detalhe (fase, estado, perfil...) para italiano; o que não for conhecido fica como está
function detailValue(t: Dict, key: string, v: unknown): string {
  if (Array.isArray(v)) return v.map((x) => detailValue(t, key, x)).join(" → ");
  if (v === null || v === undefined) return "—";
  if (typeof v === "boolean") return v ? t.app.yes : t.app.no;
  if (key === "total" && typeof v === "number") return money(v);
  if (typeof v !== "string") return String(v);
  const maps: Record<string, Record<string, string>>[] = [{ stage: t.stage }, { type: t.accountType }, { role: t.roles }];
  for (const m of maps) if (m[key]) return m[key][v] ?? v;
  if (key === "status") return t.quoteStatus[v as keyof typeof t.quoteStatus] ?? t.ticketStatus[v as keyof typeof t.ticketStatus] ?? t.activityStatus[v as keyof typeof t.activityStatus] ?? v;
  return v;
}

function detailsText(t: Dict, details: unknown): string {
  if (!details || typeof details !== "object") return "";
  return Object.entries(details as Record<string, unknown>)
    .map(([k, v]) => `${t.audit.fields[k] ?? k}: ${detailValue(t, k, v)}`)
    .join(" · ");
}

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
      <form className="card mb-4 filter-bar">
        <Select name="user" defaultValue={sp.user} emptyLabel={`${t.audit.who}: ${t.app.all}`} options={users} />
        <Select name="action" defaultValue={sp.action} emptyLabel={`${t.audit.action}: ${t.app.all}`} options={Object.keys(actionTone).map((a) => ({ value: a, label: t.audit.actions[a] ?? a }))} />
        <Select name="entity" defaultValue={sp.entity} emptyLabel={`${t.audit.entity}: ${t.app.all}`} options={entities.map((e) => ({ value: e.entity, label: t.audit.entities[e.entity] ?? e.entity }))} />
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
                <td><Badge tone={actionTone[r.action] ?? "gray"}>{t.audit.actions[r.action] ?? r.action}</Badge></td>
                <td>{t.audit.entities[r.entity] ?? r.entity} <span className="text-xs text-slate-400">{r.entityId?.slice(-8)}</span></td>
                <td className="max-w-md truncate text-xs text-slate-500">{detailsText(t, r.details)}</td>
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
