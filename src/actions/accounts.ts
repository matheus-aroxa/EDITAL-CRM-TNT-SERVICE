"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, req, num, dateVal, bool, oneOf } from "@/lib/forms";

const TYPES = ["PROSPECT", "CUSTOMER", "PARTNER"] as const;

function accountData(fd: FormData) {
  return {
    type: oneOf(fd, "type", TYPES, "PROSPECT"),
    name: req(fd, "name"),
    legalName: str(fd, "legalName"),
    vatNumber: str(fd, "vatNumber"),
    taxCode: str(fd, "taxCode"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    website: str(fd, "website"),
    address: str(fd, "address"),
    city: str(fd, "city"),
    province: str(fd, "province"),
    postalCode: str(fd, "postalCode"),
    country: str(fd, "country"),
    notes: str(fd, "notes"),
    sectorId: str(fd, "sectorId"),
    needId: str(fd, "needId"),
    channelId: str(fd, "channelId"),
    ownerId: str(fd, "ownerId"),
  };
}

// ── Cadastro (cliente / prospect / parceiro) ──

export async function createAccount(fd: FormData) {
  const s = await requireWrite("accounts");
  const acc = await db.account.create({ data: accountData(fd) });
  await audit(s.userId, "CREATE", "Account", acc.id, { name: acc.name });
  redirect(`/accounts/${acc.id}`);
}

export async function updateAccount(id: string, fd: FormData) {
  const s = await requireWrite("accounts");
  const before = await db.account.findUnique({ where: { id }, select: { type: true } });
  const acc = await db.account.update({ where: { id }, data: accountData(fd) });
  await audit(s.userId, "UPDATE", "Account", id, before?.type !== acc.type ? { type: [before?.type ?? null, acc.type] } : undefined);
  redirect(`/accounts/${id}`);
}

export async function deleteAccount(id: string) {
  const s = await requireWrite("accounts");
  await db.account.delete({ where: { id } });
  // escopo 8.4: registra QUE houve exclusão, sem guardar os dados apagados
  await audit(s.userId, "DELETE", "Account", id);
  redirect("/accounts");
}

// ── Contatos ──

function contactData(fd: FormData) {
  return {
    firstName: req(fd, "firstName"),
    lastName: str(fd, "lastName"),
    jobTitle: str(fd, "jobTitle"),
    email: str(fd, "email"),
    phone: str(fd, "phone"),
    isPrimary: bool(fd, "isPrimary"),
    notes: str(fd, "notes"),
  };
}

async function unsetOtherPrimaries(accountId: string, keepId: string, isPrimary: boolean) {
  if (isPrimary) await db.contact.updateMany({ where: { accountId, id: { not: keepId } }, data: { isPrimary: false } });
}

export async function saveContact(accountId: string, contactId: string | null, fd: FormData) {
  const s = await requireWrite("contacts");
  const data = contactData(fd);
  const c = contactId
    ? await db.contact.update({ where: { id: contactId }, data })
    : await db.contact.create({ data: { ...data, accountId } });
  await unsetOtherPrimaries(accountId, c.id, data.isPrimary);
  await audit(s.userId, contactId ? "UPDATE" : "CREATE", "Contact", c.id);
  revalidatePath(`/accounts/${accountId}`);
}

export async function deleteContact(accountId: string, id: string) {
  const s = await requireWrite("contacts");
  await db.contact.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Contact", id);
  revalidatePath(`/accounts/${accountId}`);
}

// ── Locais de intervenção ──

function siteData(fd: FormData) {
  const coords = str(fd, "coordinates");
  let latitude: number | null = null, longitude: number | null = null;
  if (coords) {
    const [a, b] = coords.split(",").map((x) => Number(x.trim()));
    if (Number.isFinite(a) && Number.isFinite(b)) { latitude = a; longitude = b; }
  }
  return {
    name: req(fd, "name"),
    address: str(fd, "address"),
    city: str(fd, "city"),
    province: str(fd, "province"),
    postalCode: str(fd, "postalCode"),
    siteTypeId: str(fd, "siteTypeId"),
    notes: str(fd, "notes"),
    latitude,
    longitude,
  };
}

export async function saveSite(accountId: string, siteId: string | null, fd: FormData) {
  const s = await requireWrite("sites");
  const data = siteData(fd);
  const site = siteId ? await db.site.update({ where: { id: siteId }, data }) : await db.site.create({ data: { ...data, accountId } });
  await audit(s.userId, siteId ? "UPDATE" : "CREATE", "Site", site.id);
  revalidatePath(`/accounts/${accountId}`);
}

export async function deleteSite(accountId: string, id: string) {
  const s = await requireWrite("sites");
  await db.site.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Site", id);
  revalidatePath(`/accounts/${accountId}`);
}

// ── Instalações / equipamentos ──

export async function saveAsset(accountId: string, assetId: string | null, fd: FormData) {
  const s = await requireWrite("assets");
  const data = {
    name: req(fd, "name"),
    siteId: str(fd, "siteId"),
    category: str(fd, "category"),
    brandModel: str(fd, "brandModel"),
    powerKw: num(fd, "powerKw"),
    installedAt: dateVal(fd, "installedAt"),
    warrantyUntil: dateVal(fd, "warrantyUntil"),
    notes: str(fd, "notes"),
  };
  const a = assetId ? await db.asset.update({ where: { id: assetId }, data }) : await db.asset.create({ data: { ...data, accountId } });
  await audit(s.userId, assetId ? "UPDATE" : "CREATE", "Asset", a.id);
  revalidatePath(`/accounts/${accountId}`);
}

export async function deleteAsset(accountId: string, id: string) {
  const s = await requireWrite("assets");
  await db.asset.delete({ where: { id } });
  await audit(s.userId, "DELETE", "Asset", id);
  revalidatePath(`/accounts/${accountId}`);
}

// ── Notas ──

export async function addNote(fd: FormData) {
  const s = await requireWrite("notes");
  const body = req(fd, "body");
  const accountId = str(fd, "accountId");
  const opportunityId = str(fd, "opportunityId");
  const n = await db.note.create({ data: { body, accountId, opportunityId, authorId: s.userId } });
  await audit(s.userId, "CREATE", "Note", n.id);
  if (accountId) revalidatePath(`/accounts/${accountId}`);
  if (opportunityId) revalidatePath(`/opportunities/${opportunityId}`);
}
