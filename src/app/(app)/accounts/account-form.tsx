import type { Account } from "@prisma/client";
import { getDict } from "@/i18n";
import { lookupOptions, userOptions } from "@/lib/lookups";
import { Field } from "@/components/ui";
import Select from "@/components/select";

// Formulário único para criar e editar cadastro
export default async function AccountForm({ action, account, cancelHref }: { action: (fd: FormData) => Promise<void>; account?: Account | null; cancelHref: string }) {
  const { t, locale } = await getDict();
  const [sectors, needs, channels, users] = await Promise.all([
    lookupOptions("SECTOR", locale), lookupOptions("NEED", locale), lookupOptions("CHANNEL", locale), userOptions(),
  ]);
  const a = account;
  return (
    <form action={action} className="card space-y-5 p-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label={`${t.account.name} *`} className="md:col-span-2"><input name="name" required defaultValue={a?.name} className="input" /></Field>
        <Field label={t.account.type}>
          <Select name="type" empty={false} defaultValue={a?.type ?? "PROSPECT"} options={(["PROSPECT", "CUSTOMER", "PARTNER"] as const).map((v) => ({ value: v, label: t.accountType[v] }))} />
        </Field>
        <Field label={t.account.legalName}><input name="legalName" defaultValue={a?.legalName ?? ""} className="input" /></Field>
        <Field label={t.account.vatNumber}><input name="vatNumber" defaultValue={a?.vatNumber ?? ""} className="input" /></Field>
        <Field label={t.account.taxCode}><input name="taxCode" defaultValue={a?.taxCode ?? ""} className="input" /></Field>
        <Field label={t.account.email}><input name="email" type="email" defaultValue={a?.email ?? ""} className="input" /></Field>
        <Field label={t.account.phone}><input name="phone" defaultValue={a?.phone ?? ""} className="input" /></Field>
        <Field label={t.account.website}><input name="website" defaultValue={a?.website ?? ""} className="input" /></Field>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        <Field label={t.account.address} className="md:col-span-3"><input name="address" defaultValue={a?.address ?? ""} className="input" /></Field>
        <Field label={t.account.city} className="md:col-span-1"><input name="city" defaultValue={a?.city ?? ""} className="input" /></Field>
        <Field label={t.account.province}><input name="province" maxLength={4} defaultValue={a?.province ?? ""} className="input" /></Field>
        <Field label={t.account.postalCode}><input name="postalCode" defaultValue={a?.postalCode ?? ""} className="input" /></Field>
      </div>
      <input type="hidden" name="country" value={a?.country ?? "IT"} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Field label={t.account.sector}><Select name="sectorId" defaultValue={a?.sectorId} options={sectors} /></Field>
        <Field label={t.account.need}><Select name="needId" defaultValue={a?.needId} options={needs} /></Field>
        <Field label={t.account.channel}><Select name="channelId" defaultValue={a?.channelId} options={channels} /></Field>
        <Field label={t.account.owner}><Select name="ownerId" defaultValue={a?.ownerId} options={users} /></Field>
      </div>
      <Field label={t.account.notes}><textarea name="notes" rows={3} defaultValue={a?.notes ?? ""} className="input" /></Field>
      <div className="flex justify-end gap-2">
        <a href={cancelHref} className="btn-secondary">{t.app.cancel}</a>
        <button className="btn-primary">{t.app.save}</button>
      </div>
    </form>
  );
}
