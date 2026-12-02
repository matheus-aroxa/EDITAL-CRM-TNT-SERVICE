import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getDict } from "@/i18n";
import { requireWrite } from "@/lib/auth";
import { updateAccount } from "@/actions/accounts";
import { PageHeader } from "@/components/ui";
import AccountForm from "../../account-form";

export default async function EditAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireWrite("accounts");
  const { t } = await getDict();
  const account = await db.account.findUnique({ where: { id } });
  if (!account) notFound();
  return (
    <>
      <PageHeader title={`${t.app.edit}: ${account.name}`} />
      <AccountForm action={updateAccount.bind(null, id)} account={account} cancelHref={`/accounts/${id}`} />
    </>
  );
}
