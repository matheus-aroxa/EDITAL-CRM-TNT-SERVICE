import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { createOpportunity } from "@/actions/opportunities";
import { PageHeader } from "@/components/ui";
import OpportunityForm from "../opportunity-form";
import { opportunityFormProps } from "../form-data";

export default async function NewOpportunityPage({ searchParams }: { searchParams: Promise<{ accountId?: string }> }) {
  const s = await requireWrite("opportunities");
  const { accountId } = await searchParams;
  const { t } = await getDict();
  const props = await opportunityFormProps();
  return (
    <>
      <PageHeader title={t.opportunity.new} />
      <OpportunityForm {...props} action={createOpportunity} initial={{ accountId, ownerId: s.userId }} cancelHref={accountId ? `/accounts/${accountId}` : "/opportunities"} />
    </>
  );
}
