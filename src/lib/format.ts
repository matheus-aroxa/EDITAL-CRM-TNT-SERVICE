// Formatação no padrão italiano/europeu (moeda em euro, data dd/mm/aaaa)
type Num = number | string | { toString(): string } | null | undefined;

export function money(v: Num, locale = "it") {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v.toString());
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);
}

/** Valor em euro sem centavos, para indicadores de leitura rápida */
export function moneyShort(v: Num) {
  if (v === null || v === undefined || v === "") return "—";
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(v.toString()));
}

export function date(d?: Date | string | null) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d));
}

export function dateTime(d?: Date | string | null) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
}

/** valor para <input type="date"> */
export function toDateInput(d?: Date | null) {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

/** valor para <input type="datetime-local"> no fuso local */
export function toDateTimeInput(d?: Date | null) {
  if (!d) return "";
  const x = new Date(d);
  const off = x.getTimezoneOffset();
  return new Date(x.getTime() - off * 60000).toISOString().slice(0, 16);
}

export function bytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function fullName(c: { firstName: string; lastName?: string | null }) {
  return [c.firstName, c.lastName].filter(Boolean).join(" ");
}
