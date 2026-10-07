"use server";

import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function loadAlerts() {
  const me = await requireUser();
  const alerts = await prisma.alert.findMany({
    where: { userId: me.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return alerts.map((alert) => ({
    id: alert.id,
    kind: alert.kind,
    title: alert.title,
    body: alert.body,
    href: alert.href,
    readAt: alert.readAt?.toISOString() ?? null,
    createdAt: alert.createdAt.toISOString(),
  }));
}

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
