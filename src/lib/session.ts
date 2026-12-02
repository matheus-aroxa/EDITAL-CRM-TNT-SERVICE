// Sessão em cookie assinado (JWT). Funciona no middleware (edge) e no servidor.
import { SignJWT, jwtVerify } from "jose";

export type SessionPayload = {
  userId: string;
  role: "ADMIN" | "SALES" | "TECHNICIAN" | "VIEWER";
  name: string;
};

export const SESSION_COOKIE = "crm_session";
const MAX_AGE = 60 * 60 * 12; // 12 horas

function key() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET não configurado");
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
}

export async function verifySession(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export const SESSION_MAX_AGE = MAX_AGE;
