import { Mail, PhoneCall } from "lucide-react";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireSession, canWrite } from "@/lib/auth";
import { dateTime, fullName, toDateTimeInput } from "@/lib/format";
import { fillTemplate } from "@/lib/mail";
import { logCommunication } from "@/actions/communications";
import { Empty, Collapsible, Badge } from "./ui";
import EmailComposer from "./email-composer";

// Histórico de comunicações + envio de e-mail com modelos + registro manual
export default async function CommunicationsPanel({ accountId, opportunityId }: { accountId: string; opportunityId?: string }) {
  const s = await requireSession();
  const { t } = await getDict();
  const [comms, account, opp, templates, me] = await Promise.all([
    db.communication.findMany({ where: opportunityId ? { opportunityId } : { accountId }, orderBy: { at: "desc" }, include: { user: { select: { name: true } }, contact: true } }),
    db.account.findUnique({ where: { id: accountId }, include: { contacts: { orderBy: { isPrimary: "desc" } } } }),
    opportunityId ? db.opportunity.findUnique({ where: { id: opportunityId }, include: { contact: true } }) : null,
    db.emailTemplate.findMany({ orderBy: { name: "asc" } }),
    db.user.findUnique({ where: { id: s.userId }, select: { name: true } }),
  ]);
  if (!account) return null;
  const contact = opp?.contact ?? account.contacts[0];
  const vars = { cliente: account.name, contatto: contact ? fullName(contact) : "", contato: contact ? fullName(contact) : "", oportunidade: opp?.title ?? "", opportunita: opp?.title ?? "", usuario: me?.name ?? "", utente: me?.name ?? "" };
  const filled = templates.map((x) => ({ id: x.id, name: x.name, subject: fillTemplate(x.subject, vars), body: fillTemplate(x.body, vars) }));
  const recipients = [
    ...account.contacts.filter((c) => c.email).map((c) => ({ email: c.email!, label: fullName(c) })),
    ...(account.email ? [{ email: account.email, label: account.name }] : []),
  ];
  const can = canWrite(s.role, "communications");

  return (
    <div className="space-y-4">
      {can && (
        <div className="flex flex-wrap gap-2">
          <Collapsible label={<><Mail size={14} /> {t.communication.sendEmail}</>} className="w-full">
            <EmailComposer
              templates={filled}
              recipients={recipients}
              accountId={accountId}
              opportunityId={opportunityId}
              labels={{ to: t.communication.to, template: t.communication.template, subject: t.communication.subject, body: t.communication.body, send: t.communication.sendEmail, sent: t.communication.sent, smtpMissing: t.communication.smtpMissing }}
            />
          </Collapsible>
          <Collapsible label={<><PhoneCall size={14} /> {t.communication.new}</>} className="w-full">
            <form action={logCommunication} className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input type="hidden" name="accountId" value={accountId} />
              {opportunityId && <input type="hidden" name="opportunityId" value={opportunityId} />}
              <div>
                <label className="label">{t.communication.type}</label>
                <select name="type" className="input">{(["CALL", "MEETING", "EMAIL", "LETTER", "OTHER"] as const).map((x) => <option key={x} value={x}>{t.communicationType[x]}</option>)}</select>
              </div>
              <div>
                <label className="label">{t.communication.direction}</label>
                <select name="direction" className="input">{(["OUTBOUND", "INBOUND"] as const).map((x) => <option key={x} value={x}>{t.direction[x]}</option>)}</select>
              </div>
              <div>
                <label className="label">{t.opportunity.contact}</label>
                <select name="contactId" className="input"><option value="">—</option>{account.contacts.map((c) => <option key={c.id} value={c.id}>{fullName(c)}</option>)}</select>
              </div>
              <div>
                <label className="label">{t.activity.startAt}</label>
                <input type="datetime-local" name="at" defaultValue={toDateTimeInput(new Date())} className="input" />
              </div>
              <div className="md:col-span-4">
                <label className="label">{t.communication.subject}</label>
                <input name="subject" required className="input" />
              </div>
              <div className="md:col-span-4">
                <label className="label">{t.communication.body}</label>
                <textarea name="body" rows={3} className="input" />
              </div>
              <div className="md:col-span-4 flex justify-end"><button className="btn-primary">{t.app.save}</button></div>
            </form>
          </Collapsible>
        </div>
      )}
      {comms.length === 0 ? <Empty>{t.app.noData}</Empty> : (
        <ul className="divide-y divide-slate-100">
          {comms.map((c) => (
            <li key={c.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge tone={c.direction === "INBOUND" ? "blue" : "teal"}>{t.communicationType[c.type]} · {t.direction[c.direction]}</Badge>
                <span className="font-medium">{c.subject}</span>
              </div>
              {c.body && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{c.body}</p>}
              <div className="mt-1 text-xs text-slate-400">
                {dateTime(c.at)}{c.user ? ` · ${c.user.name}` : ""}{c.contact ? ` · ${fullName(c.contact)}` : ""}{c.toEmail ? ` · ${c.toEmail}` : ""}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
