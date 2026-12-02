import { db } from "./db";
import type { LookupKind } from "@prisma/client";
import type { Locale } from "@/i18n";

export type Option = { value: string; label: string };

export async function lookupOptions(kind: LookupKind, locale: Locale): Promise<Option[]> {
  const rows = await db.lookup.findMany({ where: { kind, active: true }, orderBy: { order: "asc" } });
  return rows.map((r) => ({ value: r.id, label: locale === "pt" ? r.labelPt : r.labelIt }));
}

export function lookupLabel(l: { labelIt: string; labelPt: string } | null | undefined, locale: Locale) {
  if (!l) return null;
  return locale === "pt" ? l.labelPt : l.labelIt;
}

export async function userOptions(): Promise<Option[]> {
  const users = await db.user.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return users.map((u) => ({ value: u.id, label: u.name }));
}

export async function accountOptions(): Promise<Option[]> {
  const rows = await db.account.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

/** Converte um enum + dicionário em opções de <select> */
export function enumOptions<T extends string>(values: readonly T[], labels: Record<T, string>): Option[] {
  return values.map((v) => ({ value: v, label: labels[v] }));
}
