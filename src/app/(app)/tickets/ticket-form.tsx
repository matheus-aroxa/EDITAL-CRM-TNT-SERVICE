"use client";

import { useState } from "react";

type Opt = { value: string; label: string };
type Acc = { id: string; name: string; sites: Opt[]; assets: Opt[] };

export default function TicketForm({ action, accounts, users, types, priorities, labels, initial, cancelHref }: {
  action: (fd: FormData) => Promise<void>; accounts: Acc[]; users: Opt[]; types: Opt[]; priorities: Opt[]; labels: Record<string, string>;
  initial: { title?: string; description?: string | null; type?: string; priority?: string; accountId?: string | null; siteId?: string | null; assetId?: string | null; assignedToId?: string | null }; cancelHref: string;
}) {
  const [accountId, setAccountId] = useState(initial.accountId ?? "");
  const acc = accounts.find((a) => a.id === accountId);
  const same = initial.accountId === accountId;
  return (
    <form action={action} className="card space-y-4 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="md:col-span-2"><label className="label">{labels.title} *</label><input name="title" required defaultValue={initial.title} className="input" /></div>
        <div><label className="label">{labels.type}</label><select name="type" defaultValue={initial.type ?? "ASSISTANCE"} className="input">{types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
        <div><label className="label">{labels.priority}</label><select name="priority" defaultValue={initial.priority ?? "MEDIUM"} className="input">{priorities.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
        <div><label className="label">{labels.account} *</label><select name="accountId" required value={accountId} onChange={(e) => setAccountId(e.target.value)} className="input"><option value="">—</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
        <div><label className="label">{labels.site}</label><select key={`s${accountId}`} name="siteId" defaultValue={same ? initial.siteId ?? "" : ""} className="input"><option value="">—</option>{acc?.sites.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
        <div><label className="label">{labels.asset}</label><select key={`a${accountId}`} name="assetId" defaultValue={same ? initial.assetId ?? "" : ""} className="input"><option value="">—</option>{acc?.assets.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
        <div><label className="label">{labels.assignedTo}</label><select name="assignedToId" defaultValue={initial.assignedToId ?? ""} className="input"><option value="">—</option>{users.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
      </div>
      <div><label className="label">{labels.description}</label><textarea name="description" rows={5} defaultValue={initial.description ?? ""} className="input" /></div>
      <div className="flex justify-end gap-2"><a href={cancelHref} className="btn-secondary">{labels.cancel}</a><button className="btn-primary">{labels.save}</button></div>
    </form>
  );
}
