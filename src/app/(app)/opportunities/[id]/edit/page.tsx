import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { toDateInput } from "@/lib/format";
import { updateOpportunity } from "@/actions/opportunities";
import { PageHeader } from "@/components/ui";
import OpportunityForm from "../../opportunity-form";
import { opportunityFormProps } from "../../form-data";

export default async function EditOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireWrite("opportunities");
  const { t } = await getDict();
  const o = await db.opportunity.findUnique({ where: { id } });
  if (!o) notFound();
  const props = await opportunityFormProps();
  return (
    <>
      <PageHeader title={`${t.app.edit}: #${o.code} ${o.title}`} />
      <OpportunityForm
        {...props}
        action={updateOpportunity.bind(null, id)}
        cancelHref={`/opportunities/${id}`}
        initial={{ ...o, estimatedValue: o.estimatedValue?.toString() ?? null, expectedCloseDate: toDateInput(o.expectedCloseDate) }}
      />
    </>
  );
}
