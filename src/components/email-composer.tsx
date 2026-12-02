"use client";

import { useActionState, useState } from "react";
import { sendEmail } from "@/actions/communications";

type Tpl = { id: string; name: string; subject: string; body: string };
type Labels = { to: string; template: string; subject: string; body: string; send: string; sent: string; smtpMissing: string };

// Compositor de e-mail: ao escolher um modelo, preenche assunto e texto (variáveis já substituídas no servidor)
export default function EmailComposer({ templates, recipients, accountId, opportunityId, labels }: { templates: Tpl[]; recipients: { email: string; label: string }[]; accountId?: string; opportunityId?: string; labels: Labels }) {
  const [state, action, pending] = useActionState(sendEmail, undefined);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  return (
    <form action={action} className="space-y-3">
      {accountId && <input type="hidden" name="accountId" value={accountId} />}
      {opportunityId && <input type="hidden" name="opportunityId" value={opportunityId} />}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="label">{labels.to}</label>
          <input name="to" type="email" required list="crm-recipients" defaultValue={recipients[0]?.email} className="input" />
          <datalist id="crm-recipients">
            {recipients.map((r) => <option key={r.email} value={r.email}>{r.label}</option>)}
          </datalist>
        </div>
        <div>
          <label className="label">{labels.template}</label>
          <select
            className="input"
            defaultValue=""
            onChange={(e) => {
              const tpl = templates.find((x) => x.id === e.target.value);
              if (tpl) { setSubject(tpl.subject); setBody(tpl.body); }
            }}
          >
            <option value="">—</option>
            {templates.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">{labels.subject}</label>
        <input name="subject" required value={subject} onChange={(e) => setSubject(e.target.value)} className="input" />
      </div>
      <div>
        <label className="label">{labels.body}</label>
        <textarea name="body" required rows={8} value={body} onChange={(e) => setBody(e.target.value)} className="input font-mono text-xs" />
      </div>
      <div className="flex items-center justify-end gap-3">
        {state?.ok && <span className={`text-sm ${state.sent ? "text-emerald-600" : "text-amber-600"}`}>{state.sent ? labels.sent : labels.smtpMissing}</span>}
        <button className="btn-primary" disabled={pending}>{labels.send}</button>
      </div>
    </form>
  );
}
