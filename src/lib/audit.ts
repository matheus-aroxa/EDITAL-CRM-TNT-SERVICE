import { db } from "./db";
import type { Prisma } from "@prisma/client";

// Registro de atividades exigido pela Fase 5 (e útil para GDPR): quem fez o quê e quando
export async function audit(
  userId: string | null,
  action: "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "EXPORT" | "SEND",
  entity: string,
  entityId?: string | null,
  details?: Prisma.InputJsonValue,
) {
  try {
    await db.auditLog.create({ data: { userId, action, entity, entityId: entityId ?? null, details } });
  } catch (e) {
    // a auditoria nunca deve derrubar a operação principal
    console.error("audit failed", e);
  }
}
