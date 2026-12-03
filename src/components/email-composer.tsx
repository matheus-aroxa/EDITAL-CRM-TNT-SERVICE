"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { logEmail } from "@/actions/communications";
import { mailtoUrl } from "@/lib/mail";

type Tpl = { id: string; name: string; subject: string; body: string };
type Labels = { to: string; template: string; subject: string; body: string; open: string; logged: string };

// Escopo 6.1: escolher um modelo preenche assunto e texto (variáveis já substituídas no servidor);
// o botão registra a comunicação no histórico e abre o programa de e-mail do usuário com tudo pronto.
export default function EmailComposer({ templates, recipients, accountId, opportunityId, labels }: { templates: Tpl[]; recipients: { email: string; label: string }[]; accountId?: string; opportunityId?: string; labels: Labels }) {
  const [to, setTo] = useState(recipients[0]?.email ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      await logEmail(fd);
      setDone(true);
      window.location.href = mailtoUrl(to, subject, body);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {accountId && <input type="hidden" name="accountId" value={accountId} />}
      {opportunityId && <input type="hidden" name="opportunityId" value={opportunityId} />}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="label">{labels.to}</label>
          <input name="to" type="email" required list="crm-recipients" value={to} onChange={(e) => setTo(e.target.value)} className="input" />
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
        <textarea name="body" rows={8} value={body} onChange={(e) => setBody(e.target.value)} className="input font-mono text-xs" />
      </div>
      <div className="flex items-center justify-end gap-3">
        {done && <span className="text-sm text-emerald-600">{labels.logged}</span>}
        <button className="btn-primary" disabled={pending}><Mail size={15} /> {labels.open}</button>
      </div>
    </form>
  );
}
