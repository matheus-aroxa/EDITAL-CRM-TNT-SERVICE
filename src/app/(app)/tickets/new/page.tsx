import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { saveTicket } from "@/actions/tickets";
import { PageHeader } from "@/components/ui";
import TicketForm from "../ticket-form";
import { ticketFormProps } from "../form-data";

export default async function NewTicketPage({ searchParams }: { searchParams: Promise<{ accountId?: string }> }) {
  await requireWrite("tickets");
  const { accountId } = await searchParams;
  const { t } = await getDict();
  return (
    <>
      <PageHeader title={t.ticket.new} />
      <TicketForm {...await ticketFormProps()} action={saveTicket.bind(null, null)} initial={{ accountId }} cancelHref={accountId ? `/accounts/${accountId}` : "/tickets"} />
    </>
  );
}
