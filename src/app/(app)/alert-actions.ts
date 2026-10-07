"use server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function markAlertRead(id: number) {
  const me = await requireUser();
  await prisma.alert.updateMany({
    where: { id, userId: me.id, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function markAllAlertsRead() {
  const me = await requireUser();
  await prisma.alert.updateMany({
    where: { userId: me.id, readAt: null },
    data: { readAt: new Date() },
  });
}
