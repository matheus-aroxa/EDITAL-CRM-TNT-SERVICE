import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { createAccount } from "@/actions/accounts";
import { PageHeader } from "@/components/ui";
import AccountForm from "../account-form";

export default async function NewAccountPage() {
  await requireWrite("accounts");
  const { t } = await getDict();
  return (
    <>
      <PageHeader title={t.account.new} />
      <AccountForm action={createAccount} cancelHref="/accounts" />
    </>
  );
}
