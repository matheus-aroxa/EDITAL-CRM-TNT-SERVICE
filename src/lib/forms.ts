// Leitura de campos de formulário (FormData) com conversão de tipos.
// Campo vazio vira null, para não gravar string vazia no banco.

export function str(fd: FormData, k: string): string | null {
  const v = fd.get(k);
  if (v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

export function req(fd: FormData, k: string): string {
  const v = str(fd, k);
  if (!v) throw new Error(`Campo obbligatorio: ${k}`);
  return v;
}

export function num(fd: FormData, k: string): number | null {
  const v = str(fd, k);
  if (v === null) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function int(fd: FormData, k: string): number | null {
  const n = num(fd, k);
  return n === null ? null : Math.round(n);
}

export function dateVal(fd: FormData, k: string): Date | null {
  const v = str(fd, k);
  return v ? new Date(v) : null;
}

export function bool(fd: FormData, k: string): boolean {
  const v = fd.get(k);
  return v === "on" || v === "true" || v === "1";
}

export function oneOf<T extends string>(fd: FormData, k: string, values: readonly T[], fallback: T): T {
  const v = str(fd, k);
  return v && (values as readonly string[]).includes(v) ? (v as T) : fallback;
}
