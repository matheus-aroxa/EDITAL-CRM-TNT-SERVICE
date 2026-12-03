import { generateDeadlineNotifications } from "@/lib/notifications";

// Rotina diária (agendar na hospedagem, ex.: Vercel Cron): gera avisos de prazos mesmo sem ninguém navegar.
// Protegida por CRON_SECRET no cabeçalho Authorization: Bearer <segredo>.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const n = await generateDeadlineNotifications();
  return Response.json({ ok: true, notified: n });
}
