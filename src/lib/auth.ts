import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";

export type Role = SessionPayload["role"];

// Matriz de permissões: o que cada perfil pode alterar.
// Leitura é liberada para todos os perfis autenticados.
const WRITE: Record<string, Role[]> = {
  accounts: ["ADMIN", "SALES"],
  contacts: ["ADMIN", "SALES"],
  sites: ["ADMIN", "SALES", "TECHNICIAN"],
  assets: ["ADMIN", "SALES", "TECHNICIAN"],
  opportunities: ["ADMIN", "SALES"],
  quotes: ["ADMIN", "SALES"],
  activities: ["ADMIN", "SALES", "TECHNICIAN"],
  tickets: ["ADMIN", "SALES", "TECHNICIAN"],
  deadlines: ["ADMIN", "SALES", "TECHNICIAN"],
  documents: ["ADMIN", "SALES", "TECHNICIAN"],
  notes: ["ADMIN", "SALES", "TECHNICIAN"],
  communications: ["ADMIN", "SALES", "TECHNICIAN"],
  templates: ["ADMIN", "SALES"],
  settings: ["ADMIN"],
  users: ["ADMIN"],
  audit: ["ADMIN"],
};

export function canWrite(role: Role, area: keyof typeof WRITE | string) {
  return (WRITE[area] ?? ["ADMIN"]).includes(role);
}

// A sessão só vale enquanto o usuário existir e estiver ativo; perfil e nome vêm do banco,
// então desativar um usuário ou mudar o perfil vale na hora, sem esperar as 12 horas do cookie (DEF-22).
export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const store = await cookies();
  const token = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!token) return null;
  const user = await db.user.findUnique({ where: { id: token.userId }, select: { id: true, role: true, name: true, active: true } });
  if (!user || !user.active) return null;
  return { userId: user.id, role: user.role, name: user.name };
});

export async function requireSession(): Promise<SessionPayload> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

/** Usado em toda server action que altera dados */
export async function requireWrite(area: string): Promise<SessionPayload> {
  const s = await requireSession();
  if (!canWrite(s.role, area)) throw new Error("FORBIDDEN");
  return s;
}
