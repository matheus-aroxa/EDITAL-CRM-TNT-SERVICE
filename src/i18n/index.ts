import { cookies } from "next/headers";
import it from "./it";
import pt, { type Dict } from "./pt";

export type Locale = "it" | "pt";
export const LOCALE_COOKIE = "crm_locale";
const dicts: Record<Locale, Dict> = { it, pt };

// Idioma padrão é italiano (cliente final); o usuário troca no menu e a escolha fica num cookie
export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return v === "pt" ? "pt" : "it";
}

export async function getDict(): Promise<{ t: Dict; locale: Locale }> {
  const locale = await getLocale();
  return { t: dicts[locale], locale };
}

export type { Dict };
