import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { audit } from "@/lib/audit";

// Exportação de todos os dados de um cliente (direito de acesso/portabilidade do GDPR, art. 15 e 20)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const data = await db.account.findUnique({
    where: { id },
    include: {
      contacts: true, sites: true, assets: true, noteEntries: true, communications: true, deadlines: true, tickets: true, activities: true,
      opportunities: { include: { quotes: { include: { items: true } }, stageHistory: true } },
      documents: { select: { id: true, name: true, mimeType: true, size: true, category: true, createdAt: true } },
    },
  });
  if (!data) return new Response("Not found", { status: 404 });
  await audit(s.userId, "EXPORT", "Account", id);
  const filename = `export-${data.name.replace(/[^\w-]+/g, "_")}-${new Date().toISOString().slice(0, 10)}.json`;
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` },
  });
}
