import type { CurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const NEW_MARK_MS = 12 * 60 * 60 * 1000;

export type AlertInput = {
  kind: "comment" | "request" | "reply" | "video" | "plan";
  title: string;
  body: string;
  href: string;
  target: string;
};

export async function freshTargets(userId: number) {
  const since = new Date(Date.now() - NEW_MARK_MS);
  const rows = await prisma.alert.findMany({
    where: { userId, target: { not: null }, createdAt: { gte: since } },
    select: { target: true },
  });
  return new Set(rows.map((row) => row.target).filter((target): target is string => Boolean(target)));
}

export async function notifyUsers(userIds: number[], alert: AlertInput, actorId: number) {
  const ids = [...new Set(userIds)].filter((id) => id !== actorId && Number.isFinite(id));
  if (ids.length === 0) return;
  await prisma.alert.createMany({
    data: ids.map((userId) => ({ userId, ...alert })),
  });
}

async function idsWhere(where: { role?: string }) {
  const rows = await prisma.user.findMany({
    where: { active: true, ...where },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

export function adminIds() {
  return idsWhere({ role: "ADMIN" });
}

export function memberIds() {
  return idsWhere({ role: "MEMBER" });
}

export function activeUserIds() {
  return idsWhere({});
}

/** A member's plan change goes to admins. An admin's change goes to that member. */
export async function notifyPlanChange(
  actor: CurrentUser,
  opts: { memberId: number | null; title: string; body: string; href: string; target: string },
) {
  let recipients: number[] = [];
  if (actor.role === "ADMIN") {
    if (opts.memberId == null) recipients = await memberIds();
    else if (opts.memberId !== actor.id) recipients = [opts.memberId];
  } else {
    recipients = await adminIds();
  }
  await notifyUsers(
    recipients,
    { kind: "plan", title: opts.title, body: opts.body, href: opts.href, target: opts.target },
    actor.id,
  );
}
