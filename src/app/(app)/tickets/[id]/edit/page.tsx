import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { saveTicket } from "@/actions/tickets";
import { PageHeader } from "@/components/ui";
import TicketForm from "../../ticket-form";
import { ticketFormProps } from "../../form-data";

export default async function EditTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireWrite("tickets");
  const { t } = await getDict();
  const k = await db.ticket.findUnique({ where: { id } });
  if (!k) notFound();
  return (
    <>
      <PageHeader title={`${t.app.edit}: #${k.code} ${k.title}`} />
      <TicketForm {...await ticketFormProps()} action={saveTicket.bind(null, id)} initial={k} cancelHref={`/tickets/${id}`} />
    </>
  );
}
