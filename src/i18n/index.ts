import it, { type Dict } from "./it";

// O sistema é somente em italiano (escopo 2.6). getDict() mantém a mesma forma usada pelas telas.
export type Locale = "it";

export async function getDict(): Promise<{ t: Dict; locale: Locale }> {
  return { t: it, locale: "it" };
}

export type { Dict };
