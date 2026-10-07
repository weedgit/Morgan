import type { CurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type AlertInput = {
  kind: "comment" | "request" | "reply" | "video" | "plan";
  title: string;
  body: string;
  href: string;
};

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
  opts: { memberId: number | null; title: string; body: string; href: string },
) {
  let recipients: number[] = [];
  if (actor.role === "ADMIN") {
    if (opts.memberId == null) recipients = await memberIds();
    else if (opts.memberId !== actor.id) recipients = [opts.memberId];
  } else {
    recipients = await adminIds();
  }
  await notifyUsers(recipients, { kind: "plan", title: opts.title, body: opts.body, href: opts.href }, actor.id);
}
