// Parâmetros do sistema guardados no banco e editáveis pelo Administrador (DEF-11).
import { db } from "./db";

export const FOLLOWUP_DAYS_KEY = "followUpDays";
export const FOLLOWUP_DAYS_DEFAULT = 7;

export async function getFollowUpDays(): Promise<number> {
  const row = await db.setting.findUnique({ where: { key: FOLLOWUP_DAYS_KEY } });
  const n = Number(row?.value ?? process.env.FOLLOWUP_DAYS ?? FOLLOWUP_DAYS_DEFAULT);
  return Number.isInteger(n) && n >= 1 ? n : FOLLOWUP_DAYS_DEFAULT;
}
