import Link from "next/link";
import clsx from "clsx";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { saveLookup, saveParameters, saveUser, saveEmailTemplate, deleteEmailTemplate } from "@/actions/settings";
import { saveChecklistTemplate, deleteChecklistTemplate } from "@/actions/checklists";
import { PageHeader, Card, Badge, Collapsible, Field, Empty } from "@/components/ui";
import ConfirmButton from "@/components/confirm-button";
import { getFollowUpDays } from "@/lib/settings";

const KINDS = ["SECTOR", "NEED", "CHANNEL", "REQUEST_CATEGORY", "SITE_TYPE"] as const;
const ROLES = ["ADMIN", "SALES", "TECHNICIAN", "VIEWER"] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const s = await requireSession();
  const { t } = await getDict();
  const tabs = [
    ["lookups", t.nav.lookups, canWrite(s.role, "settings")],
    ["templates", t.nav.templates, true],
    ["checklists", t.nav.checklists, true],
    ["users", t.nav.users, canWrite(s.role, "users")],
    ["parameters", t.settings.parameters, canWrite(s.role, "settings")],
  ] as const;
  const visible = tabs.filter((x) => x[2]);
  const wanted = (await searchParams).tab;
  const tab = visible.find((x) => x[0] === wanted)?.[0] ?? visible[0][0];
  const canTpl = canWrite(s.role, "templates");

  return (
    <>
      <PageHeader title={t.nav.settings} />
      <nav className="mb-4 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-slate-200 [scrollbar-width:none]">
        {visible.map(([k, l]) => <Link key={k} href={`?tab=${k}`} className={clsx("-mb-px shrink-0 border-b-2 px-3 py-2 text-sm", tab === k ? "border-brand-600 font-medium text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800")}>{l}</Link>)}
      </nav>

      {tab === "lookups" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {await Promise.all(KINDS.map(async (kind) => {
            const rows = await db.lookup.findMany({ where: { kind }, orderBy: { order: "asc" } });
            return (
              <Card key={kind} title={t.lookupKind[kind]}>
                <ul className="mb-3 divide-y divide-slate-100">
                  {rows.map((l) => (
                    <li key={l.id} className="py-1.5">
                      <Collapsible label={<span className={clsx("flex w-full justify-between gap-2 text-left", !l.active && "text-slate-400 line-through")}><span>{l.label}</span><Pencil size={12} /></span>} buttonClass="w-full text-sm cursor-pointer">
                        <form action={saveLookup.bind(null, l.id)} className="grid grid-cols-6 gap-2">
                          <input type="hidden" name="kind" value={kind} />
                          <input name="label" required defaultValue={l.label} className="input col-span-4" />
                          <input name="order" type="number" defaultValue={l.order} className="input" />
                          <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={l.active} /> {t.user.active}</label>
                          <div className="col-span-6 flex justify-end"><button className="btn-primary">{t.app.save}</button></div>
                        </form>
                      </Collapsible>
                    </li>
                  ))}
                </ul>
                <form action={saveLookup.bind(null, null)} className="flex gap-2">
                  <input type="hidden" name="kind" value={kind} />
                  <input name="label" required placeholder={t.lookup.label} className="input" />
                  <input type="hidden" name="order" value={rows.length} />
                  <button className="btn-secondary"><Plus size={14} /></button>
                </form>
              </Card>
            );
          }))}
        </div>
      )}

      {tab === "templates" && (
        <Card title={t.nav.templates}>
          <p className="mb-3 text-xs text-slate-500">{t.template.variables}: <code>{"{{cliente}} {{contatto}} {{opportunita}} {{utente}}"}</code></p>
          {canTpl && <Collapsible label={<><Plus size={14} /> {t.template.new}</>} className="mb-4"><TemplateForm action={saveEmailTemplate.bind(null, null)} t={t} /></Collapsible>}
          {await (async () => {
            const rows = await db.emailTemplate.findMany({ orderBy: { name: "asc" } });
            if (!rows.length) return <Empty>{t.app.noData}</Empty>;
            return (
              <ul className="divide-y divide-slate-100">
                {rows.map((x) => (
                  <li key={x.id} className="py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div><div className="font-medium">{x.name}</div><div className="text-sm text-slate-500">{x.subject}</div></div>
                      {canTpl && <div className="flex gap-1"><Collapsible modal title={x.name} label={<Pencil size={14} />} buttonClass="btn-ghost"><TemplateForm action={saveEmailTemplate.bind(null, x.id)} t={t} x={x} /></Collapsible><form action={deleteEmailTemplate.bind(null, x.id)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={14} /></ConfirmButton></form></div>}
                    </div>
                  </li>
                ))}
              </ul>
            );
          })()}
        </Card>
      )}

      {tab === "checklists" && (
        <Card title={t.nav.checklists}>
          {canTpl && (
            <Collapsible label={<><Plus size={14} /> {t.checklist.new}</>} className="mb-4">
              <ChecklistForm action={saveChecklistTemplate.bind(null, null)} t={t} />
            </Collapsible>
          )}
          {await (async () => {
            const rows = await db.checklistTemplate.findMany({ orderBy: { name: "asc" } });
            return (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {rows.map((x) => (
                  <div key={x.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex justify-between"><div className="font-medium">{x.name}</div>{canTpl && <div className="flex gap-1"><Collapsible modal title={x.name} label={<Pencil size={13} />} buttonClass="btn-ghost"><ChecklistForm action={saveChecklistTemplate.bind(null, x.id)} t={t} x={x} /></Collapsible><form action={deleteChecklistTemplate.bind(null, x.id)}><ConfirmButton message={t.app.confirmDelete} className="btn-ghost text-red-600"><Trash2 size={13} /></ConfirmButton></form></div>}</div>
                    <ul className="mt-1 list-inside list-disc text-sm text-slate-600">{x.items.map((i) => <li key={i}>{i}</li>)}</ul>
                  </div>
                ))}
              </div>
            );
          })()}
        </Card>
      )}

      {tab === "parameters" && (
        <Card title={t.settings.parameters}>
          <form action={saveParameters} className="flex max-w-md flex-col gap-3">
            <label>
              <span className="label">{t.settings.followUpDays}</span>
              <input name="followUpDays" type="number" min={1} max={365} required defaultValue={await getFollowUpDays()} className="input w-32" />
              <span className="mt-1 block text-xs text-slate-500">{t.settings.followUpDaysHelp}</span>
            </label>
            <div><button className="btn-primary">{t.app.save}</button></div>
          </form>
        </Card>
      )}

      {tab === "users" && (
        <Card title={t.nav.users}>
          <Collapsible label={<><Plus size={14} /> {t.user.new}</>} className="mb-4"><UserForm action={saveUser.bind(null, null)} t={t} /></Collapsible>
          <div className="overflow-x-auto"><table className="table">
            <thead><tr><th>{t.user.name}</th><th>{t.user.email}</th><th>{t.user.role}</th><th>{t.user.active}</th><th /></tr></thead>
            <tbody>
              {(await db.user.findMany({ orderBy: { name: "asc" } })).map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.name}</td><td>{u.email}</td><td><Badge tone="teal">{t.roles[u.role]}</Badge></td><td>{u.active ? t.app.yes : <Badge tone="red">{t.app.no}</Badge>}</td>
                  <td className="w-20"><Collapsible label={<Pencil size={14} />} buttonClass="btn-ghost" modal><UserForm action={saveUser.bind(null, u.id)} t={t} u={u} /></Collapsible></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </Card>
      )}
    </>
  );
}

type T = Awaited<ReturnType<typeof getDict>>["t"];

function TemplateForm({ action, t, x }: { action: (fd: FormData) => Promise<void>; t: T; x?: { name: string; subject: string; body: string } }) {
  return (
    <form action={action} className="grid grid-cols-1 gap-3 md:grid-cols-4">
      <Field label={t.template.name} className="md:col-span-4"><input name="name" required defaultValue={x?.name} className="input" /></Field>
      <Field label={t.template.subject} className="md:col-span-4"><input name="subject" required defaultValue={x?.subject} className="input" /></Field>
      <Field label={t.template.body} className="md:col-span-4"><textarea name="body" required rows={8} defaultValue={x?.body} className="input font-mono text-xs" /></Field>
      <div className="flex justify-end md:col-span-4"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}

function ChecklistForm({ action, t, x }: { action: (fd: FormData) => Promise<void>; t: T; x?: { name: string; items: string[] } }) {
  return (
    <form action={action} className="space-y-2">
      <Field label={t.checklist.name}><input name="name" required defaultValue={x?.name} className="input" /></Field>
      <Field label={t.checklist.items}><textarea name="items" rows={6} defaultValue={x?.items.join("\n")} className="input" /></Field>
      <div className="flex justify-end"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}

function UserForm({ action, t, u }: { action: (fd: FormData) => Promise<void>; t: T; u?: { name: string; email: string; role: string; active: boolean } }) {
  return (
    <form action={action} className="grid grid-cols-1 gap-3 text-left md:grid-cols-3">
      <Field label={t.user.name}><input name="name" required defaultValue={u?.name} className="input" /></Field>
      <Field label={t.user.email}><input name="email" type="email" required defaultValue={u?.email} className="input" /></Field>
      <Field label={t.user.role}><select name="role" defaultValue={u?.role ?? "SALES"} className="input">{ROLES.map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}</select></Field>
      <Field label={`${t.user.password}${u ? ` (${t.user.passwordHint})` : " *"}`} className="md:col-span-2"><input name="password" type="password" minLength={8} required={!u} autoComplete="new-password" className="input" /></Field>
      {u ? <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" name="active" defaultChecked={u.active} /> {t.user.active}</label> : <div />}
      <div className="flex justify-end md:col-span-3"><button className="btn-primary">{t.app.save}</button></div>
    </form>
  );
}
