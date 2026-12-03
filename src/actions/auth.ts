"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { getSession } from "@/lib/auth";

export async function login(_prev: { error?: boolean } | undefined, fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: true };
  }
  const token = await signSession({ userId: user.id, role: user.role, name: user.name });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
  await audit(user.id, "LOGIN", "User", user.id);
  redirect("/");
}

export async function logout() {
  const s = await getSession();
  if (s) await audit(s.userId, "LOGOUT", "User", s.userId);
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
