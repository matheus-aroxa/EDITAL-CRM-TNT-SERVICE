"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireWrite } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { FOLLOWUP_DAYS_KEY } from "@/lib/settings";
import { str, req, int, bool, oneOf } from "@/lib/forms";

const KINDS = ["SECTOR", "NEED", "CHANNEL", "REQUEST_CATEGORY", "SITE_TYPE"] as const;
const ROLES = ["ADMIN", "SALES", "TECHNICIAN", "VIEWER"] as const;

// ── Classificações (setores, necessidades, canais, categorias, tipos de local) ──

export async function saveLookup(id: string | null, fd: FormData) {
  const s = await requireWrite("settings");
  const data = { kind: oneOf(fd, "kind", KINDS, "SECTOR"), label: req(fd, "label"), order: int(fd, "order") ?? 0, active: id ? bool(fd, "active") : true };
  const l = id ? await db.lookup.update({ where: { id }, data }) : await db.lookup.create({ data });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "Lookup", l.id);
  revalidatePath("/settings");
}

// ── Parâmetros do sistema (DEF-11) ──

export async function saveParameters(fd: FormData) {
  const s = await requireWrite("settings");
  const days = int(fd, "followUpDays");
  if (!days || days < 1 || days > 365) throw new Error("Valore non valido");
  await db.setting.upsert({ where: { key: FOLLOWUP_DAYS_KEY }, update: { value: String(days) }, create: { key: FOLLOWUP_DAYS_KEY, value: String(days) } });
  await audit(s.userId, "UPDATE", "Setting", FOLLOWUP_DAYS_KEY, { value: days });
  revalidatePath("/settings");
}

// ── Usuários ──

export async function saveUser(id: string | null, fd: FormData) {
  const s = await requireWrite("users");
  const password = str(fd, "password");
  const data = {
    name: req(fd, "name"),
    email: req(fd, "email").toLowerCase(),
    role: oneOf(fd, "role", ROLES, "SALES"),
    active: id ? bool(fd, "active") : true,
    ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
  };
  if (!id && !password) throw new Error("Password obbligatoria");
  // escopo 8.3: mínimo de 8 caracteres, verificado no servidor (o navegador também valida)
  if (password && password.length < 8) throw new Error("La password deve avere almeno 8 caratteri");
  if (id === s.userId && (!data.active || data.role !== "ADMIN")) throw new Error("Non puoi disattivare o declassare te stesso");
  const u = id ? await db.user.update({ where: { id }, data }) : await db.user.create({ data: { ...data, passwordHash: data.passwordHash! } });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "User", u.id, { role: u.role, active: u.active, passwordChanged: !!password });
  revalidatePath("/settings");
}

// ── Modelos de e-mail ──

export async function saveEmailTemplate(id: string | null, fd: FormData) {
  const s = await requireWrite("templates");
  const data = { name: req(fd, "name"), subject: req(fd, "subject"), body: req(fd, "body") };
  const tpl = id ? await db.emailTemplate.update({ where: { id }, data }) : await db.emailTemplate.create({ data });
  await audit(s.userId, id ? "UPDATE" : "CREATE", "EmailTemplate", tpl.id);
  revalidatePath("/settings");
}

export async function deleteEmailTemplate(id: string) {
  const s = await requireWrite("templates");
  await db.emailTemplate.delete({ where: { id } });
  await audit(s.userId, "DELETE", "EmailTemplate", id);
  revalidatePath("/settings");
}
