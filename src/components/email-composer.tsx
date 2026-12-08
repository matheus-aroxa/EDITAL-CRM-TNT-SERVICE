"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { logEmail } from "@/actions/communications";
import { mailtoUrl, fillTemplate } from "@/lib/mail";

type Tpl = { id: string; name: string; subject: string; body: string };
type Labels = { to: string; template: string; subject: string; body: string; open: string; logged: string };

// Escopo 6.1: escolher um modelo preenche assunto e texto (variáveis já substituídas no servidor);
// o botão registra a comunicação no histórico e abre o programa de e-mail do usuário com tudo pronto.
export default function EmailComposer({ templates, vars, recipients, accountId, opportunityId, labels }: { templates: Tpl[]; vars: Record<string, string>; recipients: { email: string; label: string }[]; accountId?: string; opportunityId?: string; labels: Labels }) {
  const [to, setTo] = useState(recipients[0]?.email ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState(false);
  const [tplId, setTplId] = useState("");
  const [filledBody, setFilledBody] = useState("");

  // aplica o modelo com o nome do destinatário atual em {{contatto}}
  function apply(id: string, recipient: string) {
    const tpl = templates.find((x) => x.id === id);
    if (!tpl) return;
    const contact = recipients.find((r) => r.email === recipient)?.label ?? "";
    const v = { ...vars, contatto: contact };
    const b = fillTemplate(tpl.body, v);
    setSubject(fillTemplate(tpl.subject, v));
    setBody(b);
    setFilledBody(b);
  }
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
          <input name="to" type="email" required list="crm-recipients" value={to} onChange={(e) => {
            setTo(e.target.value);
            // refaz o texto para o novo destinatário, se o usuário ainda não o editou
            if (tplId && body === filledBody) apply(tplId, e.target.value);
          }} className="input" />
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
              setTplId(e.target.value);
              apply(e.target.value, to);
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
