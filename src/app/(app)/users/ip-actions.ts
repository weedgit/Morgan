"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeIp } from "@/lib/ip";

export async function addIp(formData: FormData) {
  await requireAdmin();
  const ip = normalizeIp(String(formData.get("ip") || ""));
  const note = String(formData.get("note") || "").trim() || null;

  if (!/^[0-9a-fA-F:.]+$/.test(ip)) return { error: "Enter a valid IP address, e.g. 192.168.1.25" };
  if (await prisma.allowedIp.findUnique({ where: { ip } })) return { error: `${ip} is already in the list.` };

  await prisma.allowedIp.create({ data: { ip, note } });
  revalidatePath("/users");
  return { ok: `${ip} added.` };
}

export async function removeIp(id: number) {
  await requireAdmin();
  await prisma.allowedIp.delete({ where: { id } }).catch(() => {});
  revalidatePath("/users");
}
