"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth";

export async function markAllRead() {
  const s = await requireSession();
  await db.notification.updateMany({ where: { userId: s.userId, read: false }, data: { read: true } });
  revalidatePath("/", "layout");
}

export async function openNotification(id: string) {
  const s = await requireSession();
  const n = await db.notification.update({ where: { id, userId: s.userId }, data: { read: true } });
  redirect(n.link ?? "/notifications");
}
