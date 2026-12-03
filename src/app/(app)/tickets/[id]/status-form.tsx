"use client";

import { useState } from "react";

// Situação do chamado: a solução passa a ser obrigatória ao escolher Resolvido ou Fechado (escopo 5.1)
export default function TicketStatusForm({ action, current, resolution, options, labels }: { action: (fd: FormData) => Promise<void>; current: string; resolution: string; options: { value: string; label: string }[]; labels: { resolution: string; required: string; save: string } }) {
  const [status, setStatus] = useState(current);
  const needs = status === "RESOLVED" || status === "CLOSED";
  return (
    <form action={action} className="space-y-3">
      <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="input">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <textarea name="resolution" rows={4} required={needs} placeholder={labels.resolution} defaultValue={resolution} className="input" />
      {needs && <p className="text-xs text-slate-500">{labels.required}</p>}
      <button className="btn-primary w-full">{labels.save}</button>
    </form>
  );
}
