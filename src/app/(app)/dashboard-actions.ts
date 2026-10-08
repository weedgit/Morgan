"use server";

import { revalidatePath } from "next/cache";
import { isAdmin, requireUser } from "@/lib/auth";
import { activeUserIds, adminIds, notifyUsers } from "@/lib/alerts";
import { prisma } from "@/lib/db";
import { resolveMentions } from "@/lib/mentions";

export async function createMemberRequest(formData: FormData) {
  const me = await requireUser();
  if (isAdmin(me)) return { error: "Only members send requests to admin." };
  const body = String(formData.get("body") || "").trim();
  if (!body) return { error: "Write your request first." };
  if (body.length > 2000) return { error: "Request is too long." };

  const request = await prisma.memberRequest.create({
    data: { userId: me.id, body },
  });
  await notifyUsers(
    await adminIds(),
    {
      kind: "request",
      title: `New request from ${me.name}`,
      body: clip(body),
      href: "/#requests",
      target: `request:${request.id}`,
    },
    me.id,
  );
  revalidatePath("/");
  return { ok: "Request sent." };
}

export async function createMemberComment(formData: FormData) {
  const me = await requireUser();
  const body = String(formData.get("body") || "").trim();
  if (!body) return { error: "Write a comment first." };
  if (body.length > 2000) return { error: "Comment is too long." };

  const mentioned = await resolveMentions(body);
  const comment = await prisma.memberComment.create({
    data: {
      userId: me.id,
      body,
      mentions: { create: mentioned.map((user) => ({ userId: user.id })) },
    },
  });
  const recipients = mentioned.length > 0 ? mentioned.map((user) => user.id) : await activeUserIds();
  await notifyUsers(
    recipients,
    {
      kind: "comment",
      title: mentioned.length > 0 ? `${me.name} mentioned you` : `${me.name} posted a comment`,
      body: clip(body),
      href: `/#comment-${comment.id}`,
      target: `comment:${comment.id}`,
    },
    me.id,
  );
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
  await notifyUsers(
    [row.userId],
    {
      kind: "reply",
      title: `${me.name} replied to your request`,
      body: clip(reply),
      href: "/#requests",
      target: `request:${row.id}`,
    },
    me.id,
  );
  revalidatePath("/");
  return { ok: "Reply sent." };
}

export async function deleteMemberComment(formData: FormData) {
  const me = await requireUser();
  if (!isAdmin(me)) return { error: "Only admins can delete comments." };

  const id = Number(formData.get("id") || 0);
  if (!id) return { error: "Comment not found." };

  const row = await prisma.memberComment.findUnique({ where: { id }, select: { id: true } });
  if (!row) return { error: "Comment not found." };

  await prisma.$transaction([
    prisma.alert.deleteMany({ where: { target: `comment:${id}` } }),
    prisma.memberComment.delete({ where: { id } }),
  ]);
  revalidatePath("/");
  return { ok: "Comment deleted." };
}

export async function deleteMemberRequest(formData: FormData) {
  const me = await requireUser();
  if (!isAdmin(me)) return { error: "Only admins can delete requests." };

  const id = Number(formData.get("id") || 0);
  if (!id) return { error: "Request not found." };

  const row = await prisma.memberRequest.findUnique({ where: { id }, select: { id: true } });
  if (!row) return { error: "Request not found." };

  await prisma.$transaction([
    prisma.alert.deleteMany({ where: { target: `request:${id}` } }),
    prisma.memberRequest.delete({ where: { id } }),
  ]);
  revalidatePath("/");
  return { ok: "Request deleted." };
}

function clip(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 140 ? `${clean.slice(0, 137)}…` : clean;
}
