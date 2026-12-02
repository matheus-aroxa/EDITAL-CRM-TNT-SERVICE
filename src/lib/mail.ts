import nodemailer from "nodemailer";

// Envio real só acontece se SMTP_URL estiver configurado (ex.: smtps://usuario:senha@smtp.provedor.it:465).
// Sem SMTP, a comunicação é registrada no histórico e o sistema avisa — o servidor de e-mail é serviço de terceiros,
// fora do escopo do edital, e o cliente configura o dele na implantação.
export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  const url = process.env.SMTP_URL;
  if (!url) return false;
  const transport = nodemailer.createTransport(url);
  await transport.sendMail({ from: process.env.MAIL_FROM ?? "crm@localhost", to, subject, text });
  return true;
}

export function fillTemplate(text: string, vars: Record<string, string | null | undefined>) {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
}
