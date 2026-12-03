import { generateDeadlineNotifications, generateQuoteFollowUps } from "@/lib/notifications";

// Rotina diária opcional (escopo 5.5): gera avisos de prazos e de follow-up mesmo sem ninguém usar o sistema.
// Protegida por CRON_SECRET no cabeçalho Authorization: Bearer <segredo>.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const [deadlines, followUps] = await Promise.all([generateDeadlineNotifications(), generateQuoteFollowUps()]);
  return Response.json({ ok: true, deadlines, followUps });
}
