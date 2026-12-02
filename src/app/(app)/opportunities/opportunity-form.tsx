"use client";

import { useState } from "react";

type Opt = { value: string; label: string };
type AccountOpt = { id: string; name: string; contacts: Opt[]; sites: Opt[] };
type Labels = Record<"title" | "description" | "account" | "contact" | "site" | "category" | "priority" | "owner" | "estimatedValue" | "probability" | "expectedCloseDate" | "save" | "cancel", string>;
type Initial = { title?: string; description?: string | null; accountId?: string; contactId?: string | null; siteId?: string | null; categoryId?: string | null; priority?: string; ownerId?: string | null; estimatedValue?: string | null; probability?: number | null; expectedCloseDate?: string };

// Cliente → contatos e locais dependem do cliente escolhido; por isso o formulário roda no navegador
export default function OpportunityForm({ action, accounts, categories, users, priorities, labels, initial, cancelHref }: { action: (fd: FormData) => Promise<void>; accounts: AccountOpt[]; categories: Opt[]; users: Opt[]; priorities: Opt[]; labels: Labels; initial: Initial; cancelHref: string }) {
  const [accountId, setAccountId] = useState(initial.accountId ?? "");
  const acc = accounts.find((a) => a.id === accountId);

  return (
    <form action={action} className="card space-y-4 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <label className="label">{labels.title} *</label>
          <input name="title" required defaultValue={initial.title} className="input" />
        </div>
        <div>
          <label className="label">{labels.category}</label>
          <select name="categoryId" defaultValue={initial.categoryId ?? ""} className="input">
            <option value="">—</option>
            {categories.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{labels.account} *</label>
          <select name="accountId" required value={accountId} onChange={(e) => setAccountId(e.target.value)} className="input">
            <option value="">—</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{labels.contact}</label>
          <select key={`c-${accountId}`} name="contactId" defaultValue={initial.accountId === accountId ? initial.contactId ?? "" : acc?.contacts[0]?.value ?? ""} className="input">
            <option value="">—</option>
            {acc?.contacts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{labels.site}</label>
          <select key={`s-${accountId}`} name="siteId" defaultValue={initial.accountId === accountId ? initial.siteId ?? "" : acc?.sites[0]?.value ?? ""} className="input">
            <option value="">—</option>
            {acc?.sites.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">{labels.description}</label>
        <textarea name="description" rows={4} defaultValue={initial.description ?? ""} className="input" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div>
          <label className="label">{labels.priority}</label>
          <select name="priority" defaultValue={initial.priority ?? "MEDIUM"} className="input">
            {priorities.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{labels.owner}</label>
          <select name="ownerId" defaultValue={initial.ownerId ?? ""} className="input">
            <option value="">—</option>
            {users.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{labels.estimatedValue}</label>
          <input name="estimatedValue" type="number" step="0.01" min="0" defaultValue={initial.estimatedValue ?? ""} className="input" />
        </div>
        <div>
          <label className="label">{labels.probability}</label>
          <input name="probability" type="number" min="0" max="100" defaultValue={initial.probability ?? ""} className="input" />
        </div>
        <div>
          <label className="label">{labels.expectedCloseDate}</label>
          <input name="expectedCloseDate" type="date" defaultValue={initial.expectedCloseDate} className="input" />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <a href={cancelHref} className="btn-secondary">{labels.cancel}</a>
        <button className="btn-primary">{labels.save}</button>
      </div>
    </form>
  );
}
