"use client";

import { useState } from "react";

type Opt = { value: string; label: string };
type Acc = { id: string; name: string; sites: Opt[]; opportunities: Opt[]; tickets: Opt[] };
type Initial = {
  type?: string; title?: string; status?: string; startAt?: string; endAt?: string; assignedToId?: string | null; accountId?: string | null; siteId?: string | null;
  opportunityId?: string | null; ticketId?: string | null; outcome?: string | null; notes?: string | null; data?: Record<string, unknown> | null;
};

// Formulário de atividade da agenda. Se o tipo é "Vistoria", mostra os campos de dados técnicos.
export default function ActivityForm({ action, accounts, users, types, statuses, labels, initial, cancelHref }: {
  action: (fd: FormData) => Promise<void>; accounts: Acc[]; users: Opt[]; types: Opt[]; statuses: Opt[]; labels: Record<string, string>; initial: Initial; cancelHref: string;
}) {
  const [type, setType] = useState(initial.type ?? "MEETING");
  const [accountId, setAccountId] = useState(initial.accountId ?? "");
  const acc = accounts.find((a) => a.id === accountId);
  const d = (initial.data ?? {}) as Record<string, string | number | boolean | null>;
  const same = initial.accountId === accountId;

  return (
    <form action={action} className="card space-y-4 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div>
          <label className="label">{labels.type}</label>
          <select name="type" value={type} onChange={(e) => setType(e.target.value)} className="input">{types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </div>
        <div className="md:col-span-2">
          <label className="label">{labels.title} *</label>
          <input name="title" required defaultValue={initial.title} className="input" />
        </div>
        <div>
          <label className="label">{labels.status}</label>
          <select name="status" defaultValue={initial.status ?? "PLANNED"} className="input">{statuses.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </div>
        <div>
          <label className="label">{labels.startAt} *</label>
          <input name="startAt" type="datetime-local" required defaultValue={initial.startAt} className="input" />
        </div>
        <div>
          <label className="label">{labels.endAt}</label>
          <input name="endAt" type="datetime-local" defaultValue={initial.endAt} className="input" />
        </div>
        <div className="md:col-span-2">
          <label className="label">{labels.assignedTo}</label>
          <select name="assignedToId" defaultValue={initial.assignedToId ?? ""} className="input"><option value="">—</option>{users.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </div>
        <div>
          <label className="label">{labels.account}</label>
          <select name="accountId" value={accountId} onChange={(e) => setAccountId(e.target.value)} className="input"><option value="">—</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        </div>
        <div>
          <label className="label">{labels.site}</label>
          <select key={`s${accountId}`} name="siteId" defaultValue={same ? initial.siteId ?? "" : acc?.sites[0]?.value ?? ""} className="input"><option value="">—</option>{acc?.sites.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </div>
        <div>
          <label className="label">{labels.opportunity}</label>
          <select key={`o${accountId}`} name="opportunityId" defaultValue={same ? initial.opportunityId ?? "" : ""} className="input"><option value="">—</option>{acc?.opportunities.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </div>
        <div>
          <label className="label">{labels.ticket}</label>
          <select key={`t${accountId}`} name="ticketId" defaultValue={same ? initial.ticketId ?? "" : ""} className="input"><option value="">—</option>{acc?.tickets.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        </div>
      </div>

      {type === "INSPECTION" && (
        <fieldset className="rounded-lg border border-violet-200 bg-violet-50/50 p-4">
          <legend className="px-1 text-sm font-semibold text-violet-800">{labels.data}</legend>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div><label className="label">{labels.consumptionKwh}</label><input name="d_consumptionKwh" type="number" defaultValue={(d.consumptionKwh as number) ?? ""} className="input" /></div>
            <div><label className="label">{labels.availableAreaM2}</label><input name="d_availableAreaM2" type="number" defaultValue={(d.availableAreaM2 as number) ?? ""} className="input" /></div>
            <div><label className="label">{labels.roofType}</label><input name="d_roofType" defaultValue={(d.roofType as string) ?? ""} className="input" /></div>
            <div><label className="label">{labels.orientation}</label><input name="d_orientation" defaultValue={(d.orientation as string) ?? ""} className="input" /></div>
            <div><label className="label">{labels.existingSystems}</label><input name="d_existingSystems" defaultValue={(d.existingSystems as string) ?? ""} className="input" /></div>
            <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" name="d_photosTaken" defaultChecked={!!d.photosTaken} /> {labels.photosTaken}</label>
          </div>
        </fieldset>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div><label className="label">{labels.outcome}</label><textarea name="outcome" rows={3} defaultValue={initial.outcome ?? ""} className="input" /></div>
        <div><label className="label">{labels.notes}</label><textarea name="notes" rows={3} defaultValue={initial.notes ?? ""} className="input" /></div>
      </div>
      <div className="flex justify-end gap-2">
        <a href={cancelHref} className="btn-secondary">{labels.cancel}</a>
        <button className="btn-primary">{labels.save}</button>
      </div>
    </form>
  );
}
