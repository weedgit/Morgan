"use server";

import { revalidatePath } from "next/cache";
import { isAdmin, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function createMemberRequest(formData: FormData) {
  const me = await requireUser();
  if (isAdmin(me)) return { error: "Only members send requests to admin." };
  const body = String(formData.get("body") || "").trim();
  if (!body) return { error: "Write your request first." };
  if (body.length > 2000) return { error: "Request is too long." };

  await prisma.memberRequest.create({
    data: { userId: me.id, body },
  });
  revalidatePath("/");
  return { ok: "Request sent." };
}

export async function createMemberComment(formData: FormData) {
  const me = await requireUser();
  const body = String(formData.get("body") || "").trim();
  if (!body) return { error: "Write a comment first." };
  if (body.length > 2000) return { error: "Comment is too long." };

  await prisma.memberComment.create({ data: { userId: me.id, body } });
  revalidatePath("/");
  return { ok: "Comment posted." };
}

export async function replyToMemberRequest(formData: FormData) {
  const me = await requireUser();
  if (!isAdmin(me)) return { error: "Only admins can reply." };

  const requestId = Number(formData.get("requestId") || 0);
  if (!requestId) return { error: "Request not found." };

  const reply = String(formData.get("adminReply") || "").trim();
  if (!reply) return { error: "Write a reply first." };
  if (reply.length > 2000) return { error: "Reply is too long." };

  const row = await prisma.memberRequest.findUnique({ where: { id: requestId } });
  if (!row) return { error: "Request not found." };

  await prisma.memberRequest.update({
    where: { id: requestId },
    data: { adminReply: reply, adminReplyAt: new Date() },
  });
  revalidatePath("/");
  return { ok: "Reply sent." };
}
